import { Don } from '../../modeles/don.modele';

export interface EtapeDon {
  libelle: string;
  icone: string;
  etat: 'faite' | 'courante' | 'a-venir' | 'arret';
}

const ETAPES: Omit<EtapeDon, 'etat'>[] = [
  { libelle: 'Proposé', icone: 'bi-gift' },
  { libelle: 'Accepté', icone: 'bi-hand-thumbs-up' },
  { libelle: 'Déposé', icone: 'bi-box-seam' },
  { libelle: 'Remis', icone: 'bi-heart' },
];

/** Nombre de boîtes déjà remises à des bénéficiaires. */
export function boitesRemises(don: Don): number {
  return (don.remisesSolidaires ?? []).reduce((somme, r) => somme + r.quantite, 0);
}

export function refuseAuControle(don: Don): boolean {
  return don.controleDon?.accepte === false;
}

/** Parcours d'un don, de la proposition à la remise des boîtes. */
export function etapesDon(don: Don): EtapeDon[] {
  const arret =
    don.statut === 'REFUSE' ? { etape: 1, libelle: 'Refusé' }
    : don.statut === 'ANNULE' ? { etape: 1, libelle: 'Annulé' }
    : refuseAuControle(don) ? { etape: 2, libelle: 'Refusé au contrôle' }
    : null;
  const remises = boitesRemises(don);
  const courante = arret?.etape
    ?? (remises >= don.quantite ? ETAPES.length : don.statut === 'RECU' || remises > 0 ? 3 : don.statut === 'ACCEPTE' ? 2 : 1);

  return ETAPES.map((e, i) => {
    if (i < courante) return { ...e, etat: 'faite' };
    if (i > courante) return { ...e, etat: 'a-venir' };
    return arret ? { libelle: arret.libelle, icone: 'bi-x-lg', etat: 'arret' } : { ...e, etat: 'courante' };
  });
}

/** Ce qui se passe maintenant, expliqué au donateur. */
export function messageDon(don: Don): { icone: string; titre: string; texte: string } {
  if (don.statut === 'REFUSE') {
    return { icone: 'bi-signpost-split', titre: 'La pharmacie ne peut pas prendre ce don', texte: 'Proposez vos boîtes à une autre pharmacie.' };
  }
  if (don.statut === 'ANNULE') {
    return { icone: 'bi-arrow-repeat', titre: 'Ce don est annulé', texte: 'Vous pouvez en proposer un autre à tout moment.' };
  }
  if (refuseAuControle(don)) {
    return { icone: 'bi-clipboard-x', titre: 'Boîtes refusées au contrôle', texte: 'La pharmacie vous explique pourquoi sur la fiche du don.' };
  }
  const remises = boitesRemises(don);
  if (remises >= don.quantite) {
    return { icone: 'bi-balloon-heart', titre: 'Mission accomplie, merci', texte: 'Toutes vos boîtes ont été remises.' };
  }
  if (remises > 0) {
    return { icone: 'bi-people', titre: 'Votre don aide déjà', texte: `${remises} boîte(s) sur ${don.quantite} déjà remise(s).` };
  }
  if (don.statut === 'RECU') {
    return { icone: 'bi-shield-check', titre: 'Vos boîtes sont à la pharmacie', texte: "Elle les remettra à des personnes dans le besoin." };
  }
  if (don.statut === 'ACCEPTE') {
    return { icone: 'bi-bag-heart', titre: 'Déposez vos boîtes à la pharmacie', texte: 'Elle vous attend et contrôlera les boîtes.' };
  }
  return { icone: 'bi-hourglass-split', titre: 'La pharmacie étudie votre don', texte: 'Vous recevrez une notification dès sa réponse.' };
}
