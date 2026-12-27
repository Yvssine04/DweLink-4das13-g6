export type StatutPharmacie = 'EN_ATTENTE' | 'VALIDEE' | 'SUSPENDUE';
export type RoleMembre = 'TITULAIRE' | 'ASSISTANT';
export type StatutMembre = 'EN_ATTENTE' | 'ACTIF' | 'REFUSE';

export const JOURS_SEMAINE = ['LUNDI', 'MARDI', 'MERCREDI', 'JEUDI', 'VENDREDI', 'SAMEDI', 'DIMANCHE'] as const;
export type JourSemaine = (typeof JOURS_SEMAINE)[number];

export interface PharmacieRequete {
  nom: string;
  numeroAutorisation: string;
  adresse: string | null;
  ville: string;
  latitude: number | null;
  longitude: number | null;
  telephone: string | null;
}

export interface Pharmacie extends PharmacieRequete {
  id: number;
  statut: StatutPharmacie;
  titulaireId?: number | null;
  /** Seulement dans le détail ; absents si user-service n'a pas répondu. */
  titulairePrenom?: string | null;
  titulaireNom?: string | null;
}

/** Une pharmacie de l'utilisateur connecté, avec le rôle qu'il y occupe. */
export interface PharmacieMembre extends Pharmacie {
  role: RoleMembre;
  statutMembre: StatutMembre;
}

export interface PharmacieProche extends Pharmacie {
  distanceKm: number;
}

export interface HoraireRequete {
  jour: JourSemaine;
  /** Format HH:mm à l'envoi, HH:mm:ss dans les réponses */
  heureOuverture: string;
  heureFermeture: string;
}

export interface Horaire extends HoraireRequete {
  id: number;
}

export interface GardeRequete {
  /** Format yyyy-MM-ddTHH:mm */
  debut: string;
  fin: string;
}

export interface Garde extends GardeRequete {
  id: number;
  pharmacieId: number;
}

export interface Membre {
  id: number;
  pharmacieId: number;
  utilisateurId: number;
  role: RoleMembre;
  statut: StatutMembre;
  /** Absents si user-service n'a pas répondu. */
  prenom?: string | null;
  nom?: string | null;
}

/** « Prénom Nom », ou le numéro d'utilisateur si le nom manque. */
export function nomMembre(membre: Membre): string {
  return [membre.prenom, membre.nom].filter(Boolean).join(' ') || `Utilisateur n° ${membre.utilisateurId}`;
}

/** GET /api/pharmacies/statistiques (ADMIN) */
export interface StatistiquesPharmacies {
  total: number;
  parStatut: Record<StatutPharmacie, number>;
  parVille: Record<string, number>;
  gardesEnCours: number;
  membresEnAttente: number;
}
