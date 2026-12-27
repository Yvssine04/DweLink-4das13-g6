export const STATUTS_DON = ['EN_ATTENTE', 'ACCEPTE', 'REFUSE', 'ANNULE', 'RECU'] as const;
export type StatutDon = (typeof STATUTS_DON)[number];

/** Champs propres au don, sans ses relations. */
export interface DonBase {
  donateurId: number;
  pharmacieId: number;
  /** null pour un médicament hors catalogue : son nom est alors dans nomMedicament. */
  medicamentId: number | null;
  nomMedicament?: string | null;
  quantite: number;
  /** Format yyyy-MM-dd */
  datePeremption: string;
  statut: StatutDon;
}

export interface ControleDonRequete {
  pharmacienId: number;
  emballageIntact: boolean;
  dateValide: boolean;
  accepte: boolean;
  motifRefus: string | null;
  /** Obligatoire pour /api/controles-dons, inutile pour /api/dons/{id}/controle. */
  don?: { id: number };
}

export interface ControleDon extends ControleDonRequete {
  id: number;
  don: DonBase & { id: number };
}

export interface RemiseSolidaireRequete {
  pharmacienId: number;
  beneficiaireRef: string;
  quantite: number;
  /** Format yyyy-MM-dd */
  dateRemise: string;
  /** Obligatoire pour /api/remises-solidaires, inutile pour /api/dons/{id}/remises. */
  don?: { id: number };
}

export interface RemiseSolidaire extends RemiseSolidaireRequete {
  id: number;
  don: DonBase & { id: number };
}

/**
 * En modification, controleDon et remisesSolidaires doivent être renvoyés tels quels :
 * le backend supprime les relations absentes du corps (orphanRemoval).
 */
export interface DonRequete extends DonBase {
  controleDon?: ControleDon | null;
  remisesSolidaires?: RemiseSolidaire[];
}

export interface Don extends DonBase {
  id: number;
  controleDon: ControleDon | null;
  remisesSolidaires: RemiseSolidaire[];
}

/** Page Spring Data (10 dons par page). */
export interface PageDons {
  content: Don[];
  number: number;
  totalPages: number;
  totalElements: number;
}

/** Requetes securisees : identite extraite du JWT par le backend. medicamentId ou nomMedicament, jamais les deux. */
export type CreationDonRequete = Pick<DonBase,
  'pharmacieId' | 'medicamentId' | 'nomMedicament' | 'quantite' | 'datePeremption'>;

export type CreationControleDonRequete = Omit<ControleDonRequete,
  'pharmacienId' | 'don'>;

export type CreationRemiseSolidaireRequete = Omit<RemiseSolidaireRequete,
  'pharmacienId' | 'don'>;
