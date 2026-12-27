import { Pipe, PipeTransform } from '@angular/core';

const LIBELLES: Record<string, string> = {
  // Statuts
  EN_ATTENTE: 'En attente',
  EN_ATTENTE_VALIDATION: 'En attente de validation',
  VALIDEE: 'Validée',
  SUSPENDUE: 'Suspendue',
  SUSPENDU: 'Suspendu',
  DESACTIVE: 'Désactivé',
  ACTIF: 'Actif',
  REFUSE: 'Refusé',
  RETIRE: 'Retiré du marché',
  BLOQUE: 'Bloqué',
  PERIME: 'Périmé',
  CONFIRMEE: 'Confirmée',
  REFUSEE: 'Refusée',
  ANNULEE: 'Annulée',
  EXPIREE: 'Expirée',
  TERMINEE: 'Terminée',
  ACCEPTE: 'Accepté',
  ANNULE: 'Annulé',
  RECU: 'Reçu',
  ENVOYEE: 'Envoyée',
  ECHOUEE: 'Échouée',
  // Rôles et acteurs
  PATIENT: 'Patient',
  DONATEUR: 'Donateur',
  PHARMACIEN: 'Pharmacien',
  ADMINISTRATEUR: 'Administrateur',
  SYSTEME: 'Système',
  TITULAIRE: 'Titulaire',
  ASSISTANT: 'Assistant',
  // Jours
  LUNDI: 'Lundi',
  MARDI: 'Mardi',
  MERCREDI: 'Mercredi',
  JEUDI: 'Jeudi',
  VENDREDI: 'Vendredi',
  SAMEDI: 'Samedi',
  DIMANCHE: 'Dimanche',
  // Notifications
  INFORMATION: 'Information',
  GARDE: 'Garde',
  PHARMACIE: 'Pharmacie',
  UTILISATEUR: 'Utilisateur',
  DEMANDE_PHARMACIEN: 'Demande pharmacien',
  // Catalogue
  COMPRIME: 'Comprimé',
  GELULE: 'Gélule',
  SIROP: 'Sirop',
  INJECTION: 'Injection',
  CREME: 'Crème',
  GOUTTES: 'Gouttes',
  SPRAY: 'Spray',
  POUDRE: 'Poudre',
  SUPPOSITOIRE: 'Suppositoire',
  INHALATEUR: 'Inhalateur',
  AMBIANTE: 'Température ambiante',
  REFRIGEREE: 'Au réfrigérateur',
  // Stock
  STOCK: 'Stock',
  ACHAT: 'Achat',
  DON: 'Don',
  ENTREE: 'Entrée',
  SORTIE: 'Vente',
  RESERVATION: 'Réservation',
  AJUSTEMENT: 'Ajustement',
  LIBERATION: 'Libération',
};

/** Affiche une valeur d'énumération du backend en français. */
@Pipe({ name: 'libelle' })
export class LibellePipe implements PipeTransform {
  transform(valeur: string | null | undefined): string {
    return valeur ? (LIBELLES[valeur] ?? valeur) : '-';
  }
}
