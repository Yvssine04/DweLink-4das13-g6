# Frontend DweLink

Application Angular 22 de DweLink, en français. Elle appelle les microservices uniquement par la Gateway.

## Prérequis

- Node.js 22.22.3, 24.15 ou 26 au minimum, selon la branche installée
- Backend démarré : voir [Backend/README.md](../../Backend/README.md)

## Commandes

```powershell
npm install      # une seule fois
npm start        # ng serve, sur http://localhost:4200
npm run build    # version de production dans dist/
```

### Avec Docker

Le service `frontend` de `Backend/docker-compose.yml` compile l'application (`Dockerfile`), puis nginx la sert sur http://localhost:4200. `nginx.conf` renvoie `index.html` pour toutes les routes Angular. Après une modification du code, depuis `Backend/` :

```powershell
docker compose up -d --build frontend
```

Le conteneur et `npm start` utilisent le même port : arrêter l'un avant de lancer l'autre (`docker compose stop frontend`).

Le port 4200 est obligatoire : Keycloak et la Gateway n'acceptent que cette adresse.

Les adresses de la Gateway (5000) et de Keycloak (8180) sont dans `src/environments/environment.ts`.

## Connexion Keycloak

- Realm `dwelink`, client `gateway`.
- La page `/connexion` est un formulaire DweLink. `securite/authentification.service.ts` envoie l'identifiant et le mot de passe à Keycloak (`grant_type=password`) et reçoit les tokens.
- Les tokens sont gardés dans `sessionStorage` : la session reste ouverte après un rechargement, mais chaque onglet a la sienne.
- Le token est renouvelé (`grant_type=refresh_token`) avant une requête s'il expire dans moins de 30 secondes.
- Utilisateurs de test, mot de passe `Test1234!` :

| Identifiant | Rôle | Accès |
|---|---|---|
| `admin.dwelink` | ADMIN | pages communes et administration |
| `sami.pharmacien` | PHARMACIEN | pages communes et espace pharmacien |
| `amira.patient` | aucun | pages communes (patient, donateur) |

À chaque appel vers la Gateway, sauf `/api/auth/**`, l'application ajoute :

- `Authorization: Bearer <token>` ;
- `X-Utilisateur-Id`, lu dans le claim `utilisateurId` du token ;
- `X-User-Id` pour `/api/reservations`, car `reservation-service` attend ce nom.

Si le profil n'affiche aucun numéro d'utilisateur, ou le numéro 3 pour `amira.patient` (6 attendu), Keycloak utilise un ancien realm. Il faut recréer son conteneur : voir [Backend/README.md](../../Backend/README.md#keycloak).

## Organisation du code

```
src/app/
├── modeles/      interfaces TypeScript des DTO du backend
├── services/     un service par microservice, une méthode par endpoint
├── securite/     session Keycloak, garde de route, intercepteurs HTTP
├── partage/      en-tête, pied de page, messages, composants communs
└── pages/        une page par fonctionnalité, classées par domaine
```

Les erreurs HTTP sont traitées à un seul endroit, `securite/erreur.intercepteur.ts` : il affiche le message du backend et renvoie vers la page de connexion quand la session a expiré (401).

## Limites connues

- **Inscription** : le compte est créé dans `user-service`, pas dans Keycloak. Un nouvel inscrit ne peut pas se connecter tant qu'un administrateur n'a pas créé son accès, avec l'attribut `utilisateurId`.
- **Refus d'une pharmacie** : le backend n'a pas de statut « refusée », la pharmacie passe donc à `SUSPENDUE`. Aucun endpoint ne liste les pharmacies suspendues : `/admin/pharmacies` permet de les revalider seulement tant que la page reste ouverte.
- **Pharmacie du pharmacien** : aucun endpoint ne la renvoie. Le pharmacien saisit son numéro une fois, le navigateur le mémorise.
- **Horaires** : le formulaire gère une seule plage par jour, alors que le backend en accepte plusieurs. Toutes les plages enregistrées sont affichées.
- **Images des médicaments** : on peut les envoyer, pas les afficher, car la Gateway n'a pas de route vers `/images/**`.

## Endpoints et pages

« Connecté » : token Keycloak obligatoire, sans rôle particulier. « PHARMACIEN (page) » ou « ADMIN (page) » : seul le frontend limite l'accès, le backend ne vérifie pas le rôle.

### Utilisateurs : `utilisateur.service.ts`

| Méthode | URL | Rôle requis | Page |
|---|---|---|---|
| POST | `/api/auth/register` | public | `/inscription` |
| POST | `/api/auth/login` | public | `/connexion` (vérifier mon inscription) |
| GET | `/api/utilisateurs/{id}` | connecté | `/mon-profil` |
| GET | `/api/utilisateurs/{id}/contact` | connecté | `/mon-profil` |
| GET, PATCH | `/api/utilisateurs/moi` | JWT de user-service | **non branché** |
| PATCH | `/api/utilisateurs/{id}/statut` | JWT de user-service, ADMINISTRATEUR | **non branché** |
| POST | `/api/demandes-pharmacien` | JWT de user-service | **non branché** |
| GET | `/api/demandes-pharmacien` | JWT de user-service, ADMINISTRATEUR | **non branché** |
| POST | `/api/demandes-pharmacien/{id}/justificatifs` | JWT de user-service | **non branché** |
| PATCH | `/api/demandes-pharmacien/{id}/decision` | JWT de user-service, ADMINISTRATEUR | **non branché** |

**Pourquoi « non branché »** : la Gateway n'accepte que les tokens Keycloak et `user-service` n'accepte que son propre JWT. Aucun token ne passe les deux contrôles.

### Pharmacies : `pharmacie.service.ts`

| Méthode | URL | Rôle requis | Page |
|---|---|---|---|
| GET | `/api/pharmacies?ville=&deGarde=` | connecté | `/pharmacies`, `/admin/pharmacies` |
| GET | `/api/pharmacies/proches?lat=&lng=&rayonKm=` | connecté | `/pharmacies/proches` |
| GET | `/api/pharmacies/en-attente` | ADMIN | `/admin/pharmacies` |
| GET | `/api/pharmacies/{id}` | connecté | `/pharmacies/:id` |
| POST | `/api/pharmacies` | PHARMACIEN | `/pharmacien/pharmacies/nouvelle` |
| PUT | `/api/pharmacies/{id}` | titulaire de la pharmacie | `/pharmacien/pharmacies/:id/modifier` |
| PATCH | `/api/pharmacies/{id}/statut` | ADMIN | `/admin/pharmacies` |
| GET | `/api/pharmacies/{id}/horaires` | connecté | `/pharmacies/:id`, `/pharmacien/pharmacie` |
| PUT | `/api/pharmacies/{id}/horaires` | titulaire de la pharmacie | `/pharmacien/pharmacie` |
| GET | `/api/pharmacies/{id}/gardes` | connecté | `/pharmacies/:id`, `/pharmacien/pharmacie` |
| POST | `/api/pharmacies/{id}/gardes` | titulaire de la pharmacie | `/pharmacien/pharmacie` |
| POST | `/api/pharmacies/{id}/membres` | connecté | `/pharmacies/:id` |
| GET | `/api/pharmacies/{id}/membres` | titulaire de la pharmacie | `/pharmacien/pharmacie` |
| GET | `/api/pharmacies/{id}/membres/verifier?utilisateurId=` | connecté | `/pharmacies/:id` |
| PATCH, DELETE | `/api/pharmacies/{id}/membres/{membreId}` | titulaire de la pharmacie | `/pharmacien/pharmacie` |

### Catalogue : `catalogue.service.ts`

| Méthode | URL | Rôle requis | Page |
|---|---|---|---|
| GET | `/api/medicaments?q=&categorie=&laboratoire=` | connecté | `/medicaments` |
| GET | `/api/medicaments/{id}` | connecté | `/medicaments/:id` |
| GET | `/api/medicaments/{id}/equivalents` | connecté | `/medicaments/:id` |
| POST | `/api/medicaments` | ADMIN (page) | `/admin/medicaments/nouveau` |
| PUT | `/api/medicaments/{id}` | ADMIN (page) | `/admin/medicaments/:id/modifier` |
| PATCH | `/api/medicaments/{id}/retrait` | ADMIN (page) | `/medicaments/:id` |
| POST | `/api/medicaments/{id}/compositions` | ADMIN (page) | `/medicaments/:id` |
| DELETE | `/api/medicaments/{id}/compositions/{compositionId}` | ADMIN (page) | `/medicaments/:id` |
| POST, DELETE | `/api/medicaments/{id}/image` | ADMIN (page) | `/medicaments/:id` |
| GET | `/api/principes-actifs?q=` | connecté | `/principes-actifs` |
| POST | `/api/principes-actifs` | ADMIN (page) | `/principes-actifs` |

### Stock : `stock.service.ts`

| Méthode | URL | Rôle requis | Page |
|---|---|---|---|
| GET | `/api/disponibilite?medicamentId=&lat=&lng=&rayonKm=` | connecté | `/disponibilite` |
| GET | `/api/articles-stock?pharmacieId=` | connecté | `/pharmacien/stock`, `/reservations/nouvelle` |
| POST | `/api/articles-stock` | PHARMACIEN (page) | `/pharmacien/stock` |
| GET, PATCH, DELETE | `/api/articles-stock/{id}` | PHARMACIEN (page) | `/pharmacien/stock/:id` |
| POST | `/api/articles-stock/{id}/lots` | PHARMACIEN (page) | `/pharmacien/stock/:id` |
| GET, POST | `/api/articles-stock/{id}/mouvements` | PHARMACIEN (page) | `/pharmacien/stock/:id` |
| PATCH | `/api/lots/{id}/statut` | PHARMACIEN (page) | `/pharmacien/stock/:id` |
| POST | `/api/stock/reservations` | connecté | **interne**, prévu pour `reservation-service` |

### Réservations : `reservation.service.ts`

| Méthode | URL | Rôle requis | Page |
|---|---|---|---|
| POST | `/api/reservations` | connecté | `/reservations/nouvelle` |
| GET | `/api/reservations/mes-reservations?statut=` | connecté | `/reservations` |
| GET | `/api/reservations/{id}` | patient propriétaire | `/reservations/:id` |
| GET | `/api/reservations/{id}/historique` | patient propriétaire | `/reservations/:id` |
| PATCH | `/api/reservations/{id}/annuler` | patient propriétaire | `/reservations/:id` |
| GET | `/api/reservations?pharmacieId=&statut=` | PHARMACIEN (page) | `/pharmacien/reservations` |
| PATCH | `/api/reservations/{id}/confirmer` | PHARMACIEN (page) | `/pharmacien/reservations` |
| PATCH | `/api/reservations/{id}/refuser` | PHARMACIEN (page) | `/pharmacien/reservations` |
| PATCH | `/api/reservations/{id}/terminer` | PHARMACIEN (page) | `/pharmacien/reservations` |

### Dons : `don.service.ts`

| Méthode | URL | Rôle requis | Page |
|---|---|---|---|
| GET | `/api/dons/mes-dons?donateurId=` | connecté | `/dons` |
| POST | `/api/dons` | connecté | `/dons/nouveau` |
| GET, DELETE | `/api/dons/{id}` | connecté | `/dons/:id` |
| PUT | `/api/dons/{id}` | connecté | `/dons/:id/modifier`, `/dons/:id` (marquer comme reçu) |
| PATCH | `/api/dons/{id}/annuler` | connecté | `/dons/:id` |
| GET | `/api/dons?pharmacieId=&statut=&page=` | PHARMACIEN (page) | `/pharmacien/dons` |
| PATCH | `/api/dons/{id}/decision` | PHARMACIEN (page) | `/pharmacien/dons`, `/dons/:id` |
| POST | `/api/dons/{id}/controle` | PHARMACIEN (page) | `/dons/:id` |
| POST | `/api/dons/{id}/remises` | PHARMACIEN (page) | `/dons/:id` |
| GET, DELETE | `/api/controles-dons`, `/api/controles-dons/{id}` | PHARMACIEN (page) | `/pharmacien/controles` |
| POST, PUT | `/api/controles-dons`, `/api/controles-dons/{id}` | PHARMACIEN (page) | `/pharmacien/controles/nouveau`, `/pharmacien/controles/:id/modifier` |
| GET, DELETE | `/api/remises-solidaires`, `/api/remises-solidaires/{id}` | PHARMACIEN (page) | `/pharmacien/remises` |
| POST, PUT | `/api/remises-solidaires`, `/api/remises-solidaires/{id}` | PHARMACIEN (page) | `/pharmacien/remises/nouvelle`, `/pharmacien/remises/:id/modifier` |

### Notifications : `notification.service.ts`

| Méthode | URL | Rôle requis | Page |
|---|---|---|---|
| GET | `/api/notifications?lue=` | connecté | `/notifications` |
| GET | `/api/notifications/non-lues/nombre` | connecté | badge de l'en-tête |
| PUT | `/api/notifications/{id}/lue` | connecté | `/notifications` |
| PUT | `/api/notifications/tout-lu` | connecté | `/notifications` |
| GET, PUT | `/api/notifications/preferences` | connecté | `/notifications/preferences` |
| POST | `/api/notifications` | ADMIN | `/admin/notifications` |
