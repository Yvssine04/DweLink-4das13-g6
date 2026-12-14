export type RoleUtilisateur = 'PATIENT' | 'PHARMACIEN' | 'ADMINISTRATEUR';
export type StatutCompte = 'EN_ATTENTE_VALIDATION' | 'ACTIF' | 'SUSPENDU' | 'DESACTIVE';

export interface InscriptionRequete {
  email: string;
  motDePasse: string;
  prenom: string;
  nom: string;
  telephone: string | null;
  role: RoleUtilisateur;
}

export interface ConnexionRequete {
  email: string;
  motDePasse: string;
}

export interface AuthReponse {
  token: string;
  type: string;
  id: number;
  email: string;
  prenom: string;
  nom: string;
  role: RoleUtilisateur;
  statut: StatutCompte;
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

/** UserContactResponse : GET /api/utilisateurs/{id}/contact */
export interface ContactUtilisateur {
  id: number;
  email: string;
  prenom: string;
  nom: string;
  telephone: string | null;
}
