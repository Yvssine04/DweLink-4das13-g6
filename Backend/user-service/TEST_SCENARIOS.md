# User-Service — Test Scenarios

This document lists all functional, security, and end-to-end test scenarios for `user-service` and its Angular frontend integration.

**Environment:**
- Frontend: `http://localhost:4200`
- API Gateway: `http://localhost:5000`
- User Service: `http://localhost:8081`
- Keycloak: `http://localhost:8180`
- Test accounts: `admin.dwelink`, `amira.patient` (Password: `Test1234!`)

---

## 1. User Registration & Authentication

### 1.1 Register as Patient / Donateur
- **Steps:**
  1. Navigate to `/inscription`.
  2. Select `Patient` or `Donateur`, fill in `prenom`, `nom`, `email`, `motDePasse` (min 6 chars), optional `telephone`.
  3. Submit the form (`POST /api/auth/register`).
- **Expected:**
  - Account is created with status `ACTIF`.
  - Keycloak user is created automatically with the corresponding role.
  - Success message displays the user ID and a **Se connecter** button (no admin intervention required).
  - User can immediately sign in at `/connexion`.

### 1.2 Register as Pharmacien
- **Steps:**
  1. Navigate to `/inscription`.
  2. Select `Pharmacien`, fill in the form, and submit (`POST /api/auth/register`).
- **Expected:**
  - Account is created with role `PHARMACIEN` and status `EN_ATTENTE_VALIDATION`.
  - User can sign in via Keycloak, but does **not** yet have the `PHARMACIEN` role in their JWT token (no **Espace pharmacien** button yet).

### 1.3 Duplicate Email Registration
- **Steps:** Register with an email that already exists.
- **Expected:** Backend returns `409 Conflict` (`Un compte existe déjà avec cet email`).

---

## 2. Pharmacist Request & Justificatifs (`/demande-pharmacien`)

### 2.1 Submit a Pharmacist Request
- **Precondition:** Signed in as a non-pharmacist user (e.g., `amira.patient` or newly registered pharmacist).
- **Steps:**
  1. Open the profile menu → **Devenir pharmacien** (`/demande-pharmacien`).
  2. Fill in `diplome`, `universite`, `anneeObtention`, `numeroCin`, and optional `anneesExperience`, then submit (`POST /api/demandes-pharmacien`).
- **Expected:**
  - Request is created with status `DEPOSEE` (`201 Created`).
  - The request appears in the list below with its status and an empty justificatifs section.

### 2.2 Add Justificatifs to a Request
- **Steps:**
  1. On a `DEPOSEE` request in `/demande-pharmacien`, select a type (`DIPLOME`, `CARTE_ORDRE`, or `PIECE_IDENTITE`) and enter `nomFichier` (e.g., `diplome.pdf`).
  2. Click **Ajouter** (`POST /api/demandes-pharmacien/{id}/justificatifs`).
- **Expected:**
  - Justificatif is saved (`201 Created`) and immediately listed under the request.

### 2.3 Prevent Duplicate Active Request (`409 Conflict`)
- **Steps:**
  1. Attempt to submit a second request (`POST /api/demandes-pharmacien`) while the user already has a request in status `DEPOSEE` or `APPROUVEE`.
- **Expected:**
  - Frontend hides the creation form when an active/approved request exists.
  - Direct API call returns `409 Conflict`.

### 2.4 View Own Requests
- **Steps:** Call `GET /api/demandes-pharmacien/mes-demandes` or reload `/demande-pharmacien`.
- **Expected:** Returns only the requests belonging to the authenticated user (`utilisateurId` claim), including their justificatifs and any admin decision comment.

---

## 3. Admin Pharmacist Approval (`/admin/demandes-pharmacien`)

### 3.1 Filter Requests by Status
- **Precondition:** Signed in as `admin.dwelink`.
- **Steps:**
  1. Navigate to **Admin** → **Demandes pharmacien** (`/admin/demandes-pharmacien`).
  2. Switch between tabs: **Déposées** (`DEPOSEE`), **Approuvées** (`APPROUVEE`), **Refusées** (`REFUSEE`).
- **Expected:** Requests are filtered by status and display applicant info, `diplome`, `universite`, `anneeObtention`, `numeroCin`, `anneesExperience`, and attached justificatifs.

### 3.2 Approve a Pharmacist Request
- **Steps:**
  1. On a `DEPOSEE` request, enter an optional comment and click **Approuver** (`PATCH /api/demandes-pharmacien/{id}/decision` with `{ decision: "APPROUVEE", commentaire }`).
- **Expected:**
  - Request moves to `APPROUVEE`.
  - User's account status becomes `ACTIF` and `PHARMACIEN` role is assigned in Keycloak.

### 3.3 Post-Approval Re-login Flow
- **Steps:**
  1. Sign in as the approved user and open `/demande-pharmacien`.
  2. Observe the prompt asking the user to sign in again.
  3. Click **Se reconnecter** and sign in again.
- **Expected:**
  - The new JWT token contains `ROLE_PHARMACIEN`.
  - **Espace pharmacien** is now visible in the header and accessible.

### 3.4 Refuse a Pharmacist Request
- **Steps:**
  1. On a `DEPOSEE` request, enter a reason in the comment field and click **Refuser** (`PATCH /api/demandes-pharmacien/{id}/decision` with `{ decision: "REFUSEE", commentaire }`).
- **Expected:**
  - Request moves to `REFUSEE`.
  - The applicant sees the `REFUSEE` status and the admin's comment on `/demande-pharmacien`, and can submit a new request.

---

## 4. Admin Account Management (`/admin/utilisateurs`)

### 4.1 List All Accounts
- **Precondition:** Signed in as `admin.dwelink`.
- **Steps:** Navigate to **Admin** → **Utilisateurs** (`/admin/utilisateurs`, `GET /api/utilisateurs`).
- **Expected:** Displays all accounts with `id`, `prenom`, `nom`, `email`, `role`, and `statut`, plus search filtering.

### 4.2 Non-Admin Access Control (`403 Forbidden`)
- **Steps:** Call `GET /api/utilisateurs` with a non-admin JWT (e.g., `ROLE_PATIENT`).
- **Expected:** Returns `403 Forbidden`.

### 4.3 Change User Account Status
- **Steps:**
  1. Click **Suspendre**, **Désactiver**, or **Activer** on another user's card.
  2. Confirm the action in the inline prompt (`PATCH /api/utilisateurs/{id}/statut`).
- **Expected:** Account status updates in PostgreSQL and Keycloak (`enabled` flag).

### 4.4 Prevent Self-Status Modification
- **Steps:** Locate the logged-in admin's own account in `/admin/utilisateurs`.
- **Expected:** Action buttons are hidden and replaced with `"Vous ne pouvez pas modifier votre propre statut."`.

---

## 5. Profile & Preferences (`/mon-profil`)

### 5.1 Update Profile Preferences
- **Precondition:** Signed in as any user.
- **Steps:**
  1. Navigate to `/mon-profil`.
  2. Update `langue` (`fr`, `ar`, `en`) and `rayonRechercheKm` (e.g., `25`).
  3. Click **Enregistrer** (`PATCH /api/utilisateurs/moi`).
- **Expected:**
  - Changes are saved and persist across page reloads.

---

## 6. Automated Test Coverage

Run backend tests:
```powershell
cd Backend/user-service
mvn test
```

- `UserServiceImplTest`: Unit tests for registration, pharmacist request submission, `409 Conflict` on duplicate active request, `getMesDemandesPharmacien`, `getAllUsers`, and status updates.
- `UserControllerSecurityTest`: `@WebMvcTest` security tests verifying `403 Forbidden` for non-admin on `GET /api/utilisateurs`, `200 OK` for `ROLE_ADMIN`, and `200 OK` on `GET /api/demandes-pharmacien/mes-demandes`.
