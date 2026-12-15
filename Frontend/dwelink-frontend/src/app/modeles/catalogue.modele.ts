export const FORMES = [
  'COMPRIME', 'GELULE', 'SIROP', 'INJECTION', 'CREME',
  'GOUTTES', 'SPRAY', 'POUDRE', 'SUPPOSITOIRE', 'INHALATEUR',
] as const;
export type FormePharmaceutique = (typeof FORMES)[number];

export const CONSERVATIONS = ['AMBIANTE', 'REFRIGEREE'] as const;
export type ConditionConservation = (typeof CONSERVATIONS)[number];

export type StatutMedicament = 'ACTIF' | 'RETIRE';

export interface PrincipeActif {
  id: number;
  nomDci: string;
}

export interface PrincipeActifRequete {
  nomDci: string;
}

export interface CompositionRequete {
  principeActifId: number;
  dosage: number;
  unite: string;
}

export interface Composition extends CompositionRequete {
  id: number;
  nomDci: string;
}

/** MedicamentUpdateRequest : la composition se modifie par ses propres endpoints. */
export interface MedicamentModification {
  nomCommercial: string;
  codeBarres: string;
  forme: FormePharmaceutique;
  ordonnanceRequise: boolean | null;
  conditionConservation: ConditionConservation | null;
  stupefiant: boolean | null;
  categorie: string | null;
  laboratoire: string | null;
}

export interface MedicamentRequete extends MedicamentModification {
  compositions: CompositionRequete[];
}

export interface Medicament extends MedicamentModification {
  id: number;
  statut: StatutMedicament;
  dateRetrait: string | null;
  /** Nom du fichier enregistré par catalog-service (pas une URL complète). */
  imageUrl: string | null;
  compositions: Composition[];
}
