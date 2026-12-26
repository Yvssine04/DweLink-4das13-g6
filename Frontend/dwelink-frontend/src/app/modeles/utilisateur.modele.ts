export type RoleUtilisateur = 'PATIENT' | 'DONATEUR' | 'PHARMACIEN' | 'ADMINISTRATEUR';
export type StatutCompte = 'EN_ATTENTE_VALIDATION' | 'ACTIF' | 'SUSPENDU' | 'DESACTIVE';

export interface InscriptionRequete {
  email: string;
  motDePasse: string;
  prenom: string;
  nom: string;
  telephone: string | null;
  role: RoleUtilisateur;
}

/** Réponse de POST /api/auth/register */
export interface AuthReponse {
  id: number;
  email: string;
  prenom: string;
  nom: string;
  role: RoleUtilisateur;
  statut: StatutCompte;
}

/** ProfilResponse : GET et PATCH /api/utilisateurs/moi */
export interface Profil {
  id: number;
  email: string;
  prenom: string;
  nom: string;
  telephone: string | null;
  adresse: string | null;
  role: RoleUtilisateur;
  statut: StatutCompte;
  dateCreation: string | null;
}

/** L'email et le rôle ne sont pas modifiables par l'utilisateur. */
export interface ProfilRequete {
  prenom: string;
  nom: string;
  telephone: string;
  adresse: string;
}

/** UserInternalResponse : GET /api/utilisateurs/{id} */
export interface Utilisateur {
  id: number;
  email: string;
  prenom: string;
  nom: string;
  role: RoleUtilisateur;
  statut: StatutCompte;
}

/** Coordonnées du patient d'une réservation : GET /api/reservations/{id}/patient */
export interface ContactPatient {
  id: number;
  email: string;
  prenom: string;
  nom: string;
  telephone: string | null;
  adresse: string | null;
}
