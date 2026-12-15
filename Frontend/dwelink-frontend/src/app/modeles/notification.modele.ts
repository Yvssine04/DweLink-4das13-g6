export type StatutEnvoi = 'EN_ATTENTE' | 'ENVOYEE' | 'ECHOUEE';

export interface NotificationRequete {
  destinataireId: number;
  type: string;
  titre: string;
  message: string;
}

export interface NotificationDweLink extends NotificationRequete {
  id: string;
  lue: boolean;
  statutEnvoi: StatutEnvoi;
  dateCreation: string;
}

/** GET /api/notifications/statistiques (ADMIN) */
export interface StatistiquesNotifications {
  total: number;
  nonLues: number;
  parType: Record<string, number>;
  parStatutEnvoi: Record<StatutEnvoi, number>;
  /** Du plus ancien à aujourd'hui, jour au format yyyy-MM-dd */
  septDerniersJours: { jour: string; nombre: number }[];
}

export interface PreferenceRequete {
  applicationActivee: boolean;
  emailActive: boolean;
}

export interface Preference extends PreferenceRequete {
  utilisateurId: number;
}
