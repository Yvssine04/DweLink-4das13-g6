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

export interface PreferenceRequete {
  applicationActivee: boolean;
  emailActive: boolean;
}

export interface Preference extends PreferenceRequete {
  utilisateurId: number;
}
