import { NotificationDweLink } from '../modeles/notification.modele';

/** Icône d'une notification : le domaine en contour, et une petite pastille pour ce qui s'est passé. */
export interface ApparenceNotification {
  icone: string;
  etat: string;
  /** Seuls les refus et alertes sont marqués en rouge. */
  alerte?: boolean;
}

export function apparenceNotification(n: NotificationDweLink): ApparenceNotification {
  const titre = n.titre.toLowerCase();
  if (n.type === 'RESERVATION') {
    if (titre.includes('nouvelle')) return { icone: 'bi-bag', etat: 'bi-plus-lg' };
    if (titre.includes('confirm')) return { icone: 'bi-bag', etat: 'bi-check-lg' };
    if (titre.includes('refus')) return { icone: 'bi-bag', etat: 'bi-x-lg', alerte: true };
    if (titre.includes('expir')) return { icone: 'bi-bag', etat: 'bi-clock' };
    if (titre.includes('annul')) return { icone: 'bi-bag', etat: 'bi-dash-lg' };
    if (titre.includes('retir') || titre.includes('termin')) return { icone: 'bi-bag-check', etat: 'bi-check-all' };
    return { icone: 'bi-bag', etat: 'bi-arrow-repeat' };
  }
  if (n.type === 'STOCK') return { icone: 'bi-box-seam', etat: 'bi-exclamation-lg', alerte: true };
  if (n.type === 'PHARMACIE') return { icone: 'bi-shop', etat: 'bi-info-lg' };
  if (n.type.startsWith('DON')) {
    if (titre.includes('nouveau')) return { icone: 'bi-heart', etat: 'bi-plus-lg' };
    if (titre.includes('accept')) return { icone: 'bi-heart', etat: 'bi-check-lg' };
    if (titre.includes('refus')) return { icone: 'bi-heart', etat: 'bi-x-lg', alerte: true };
    return { icone: 'bi-heart', etat: 'bi-arrow-repeat' };
  }
  if (n.type === 'UTILISATEUR') return { icone: 'bi-person', etat: 'bi-plus-lg' };
  if (n.type === 'DEMANDE_PHARMACIEN') {
    if (titre.includes('approuv')) return { icone: 'bi-patch-check', etat: 'bi-check-lg' };
    if (titre.includes('refus')) return { icone: 'bi-patch-check', etat: 'bi-x-lg', alerte: true };
    return { icone: 'bi-patch-check', etat: 'bi-plus-lg' };
  }
  return { icone: 'bi-bell', etat: 'bi-info-lg' };
}

/** Page à ouvrir quand on clique sur la notification. */
export function lienNotification(n: NotificationDweLink, estAdmin: boolean): string {
  switch (n.type) {
    case 'RESERVATION': {
      if (n.titre.startsWith('Nouvelle')) return '/pharmacien/reservations';
      const id = /\bRES-(\d+)\b(?!-)/.exec(n.message)?.[1];
      return id ? `/reservations/${id}` : '/reservations';
    }
    case 'STOCK':
      return '/pharmacien/stock';
    case 'PHARMACIE':
      return estAdmin ? '/admin/pharmacies' : '/pharmacien/pharmacie';
    case 'UTILISATEUR':
      return '/admin/utilisateurs';
    case 'DEMANDE_PHARMACIEN':
      return estAdmin ? '/admin/demandes-pharmacien' : '/demande-pharmacien';
    case 'DON': {
      const id = /\bDon n° (\d+)/.exec(n.message)?.[1];
      return id ? `/dons/${id}` : '/dons';
    }
    default:
      return '/notifications';
  }
}

/** Date relative, par exemple « Il y a 5 min » ou « Hier ». */
export function ilYa(date: string): string {
  const minutes = Math.floor((Date.now() - new Date(date).getTime()) / 60_000);
  if (minutes < 1) return "À l'instant";
  if (minutes < 60) return `Il y a ${minutes} min`;
  const heures = Math.floor(minutes / 60);
  if (heures < 24) return `Il y a ${heures} h`;
  const jours = Math.floor(heures / 24);
  if (jours === 1) return 'Hier';
  if (jours < 7) return `Il y a ${jours} jours`;
  return new Date(date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
}
