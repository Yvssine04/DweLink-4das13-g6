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
  langue: string | null;
  rayonRechercheKm: number | null;
  dateCreation: string | null;
}

/** L'email et le rôle ne sont pas modifiables par l'utilisateur. */
export interface ProfilRequete {
  prenom: string;
  nom: string;
  telephone: string;
  adresse: string;
  langue: string;
  rayonRechercheKm: number | null;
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

export type StatutDemande = 'DEPOSEE' | 'APPROUVEE' | 'REFUSEE';
export type TypeJustificatif = 'DIPLOME' | 'CARTE_ORDRE' | 'PIECE_IDENTITE';

export interface Justificatif {
  id: number;
  type: TypeJustificatif;
  nomFichier: string;
  contentType?: string | null;
  hasFile?: boolean;
  dateAjout?: string | null;
}

export interface DemandePharmacien {
  id: number;
  utilisateurId: number;
  emailUtilisateur: string;
  nomCompletUtilisateur: string;
  diplome: string;
  universite: string;
  anneeObtention: number;
  numeroCin: string;
  anneesExperience?: number | null;
  statut: StatutDemande;
  dateDepot: string;
  dateDecision: string | null;
  examineePar: number | null;
  commentaireDecision: string | null;
  justificatifs: Justificatif[];
}

export interface DemandePharmacienRequete {
  diplome: string;
  universite: string;
  anneeObtention: number;
  numeroCin: string;
  anneesExperience?: number | null;
}

export interface JustificatifRequete {
  type: TypeJustificatif;
  nomFichier: string;
}

export interface DecisionDemandeRequete {
  decision: 'APPROUVEE' | 'REFUSEE';
  commentaire?: string;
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
