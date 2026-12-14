export const STATUTS_RESERVATION = [
  'EN_ATTENTE', 'CONFIRMEE', 'REFUSEE', 'ANNULEE', 'EXPIREE', 'TERMINEE',
] as const;
export type StatutReservation = (typeof STATUTS_RESERVATION)[number];
export type TypeActeur = 'PATIENT' | 'PHARMACIEN' | 'SYSTEME';

export interface LigneReservationRequete {
  medicamentId: number;
  nomMedicament: string;
  quantite: number;
  prixUnitaire: number;
  ordonnanceRequise: boolean;
}

export interface ReservationRequete {
  pharmacieId: number;
  lignes: LigneReservationRequete[];
}

export interface LigneReservation extends LigneReservationRequete {
  id: number;
}

export interface Reservation {
  id: number;
  reference: string;
  patientId: number;
  pharmacieId: number;
  statut: StatutReservation;
  codeRetrait: string | null;
  dateCreation: string;
  dateLimiteReponse: string | null;
  dateLimiteRetrait: string | null;
  lignes: LigneReservation[];
}

export interface HistoriqueStatut {
  id: number;
  ancienStatut: StatutReservation | null;
  nouveauStatut: StatutReservation;
  acteurId: number | null;
  typeActeur: TypeActeur;
  motif: string | null;
  dateChangement: string;
}
