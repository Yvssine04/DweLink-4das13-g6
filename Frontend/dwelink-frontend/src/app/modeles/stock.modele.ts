export type OrigineLot = 'ACHAT' | 'DON';
export type StatutLot = 'ACTIF' | 'BLOQUE' | 'PERIME';
export type TypeMouvement = 'ENTREE' | 'SORTIE' | 'RESERVATION' | 'AJUSTEMENT' | 'LIBERATION';
export interface ArticleStockRequete {
  pharmacieId: number;
  medicamentId: number;
  seuilMinimal: number;
  prixVente: number;
}

export interface ArticleStockModification {
  seuilMinimal: number | null;
  prixVente: number | null;
}

export interface LotRequete {
  numeroLot: string;
  /** Format yyyy-MM-dd */
  datePeremption: string;
  quantite: number;
  origine: OrigineLot;
}

export interface Lot extends LotRequete {
  id: string;
  quantiteReservee: number;
  statut: StatutLot;
  estPerime: boolean;
}

export interface ArticleStock extends ArticleStockRequete {
  id: string;
  quantiteDisponible: number;
  estFaible: boolean;
  lots: Lot[];
}

/** SORTIE = vente ; AJUSTEMENT = correction d'un lot (lotId obligatoire). Les autres types sont refusés ici. */
export interface MouvementRequete {
  type: 'SORTIE' | 'AJUSTEMENT';
  quantite: number;
  lotId: string | null;
  motif: string | null;
}

export interface Mouvement {
  id: string;
  articleStockId: string;
  lotId: string;
  numeroLot: string;
  type: TypeMouvement;
  quantite: number;
  motif: string | null;
  dateMouvement: string;
}

export interface Disponibilite {
  pharmacieId: number;
  nomPharmacie: string;
  adresse: string | null;
  ville: string;
  telephone: string | null;
  distanceKm: number;
  quantiteDisponible: number;
  prixVente: number;
}
