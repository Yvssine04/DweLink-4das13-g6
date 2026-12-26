import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, OnInit, computed, inject, input, numberAttribute, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { HistoriqueStatut, Reservation, StatutReservation } from '../../modeles/reservation.modele';
import { Etat, EtatListe } from '../../partage/etat-liste';
import { LibellePipe } from '../../partage/libelle.pipe';
import { MessageService } from '../../partage/message.service';
import { ReferentielService } from '../../partage/referentiel.service';
import { Statut } from '../../partage/statut';
import { ReservationService } from '../../services/reservation.service';

interface Etape {
  libelle: string;
  icone: string;
  etat: 'faite' | 'courante' | 'a-venir' | 'arret';
}

const LIBELLES_ETAPES: Omit<Etape, 'etat'>[] = [
  { libelle: 'Créée', icone: 'bi-bag-plus' },
  { libelle: 'Confirmée par la pharmacie', icone: 'bi-patch-check' },
  { libelle: 'Retirée en pharmacie', icone: 'bi-bag-check' },
];
/** Étape atteinte pour chaque statut du parcours normal. */
const AVANCEMENT: Partial<Record<StatutReservation, number>> = { EN_ATTENTE: 1, CONFIRMEE: 2, TERMINEE: 2 };
/** Statuts qui arrêtent le parcours, et l'étape où il s'arrête. */
const ARRETS: Partial<Record<StatutReservation, { etape: number; libelle: string }>> = {
  REFUSEE: { etape: 1, libelle: 'Refusée par la pharmacie' },
  ANNULEE: { etape: 1, libelle: 'Annulée' },
  EXPIREE: { etape: 2, libelle: 'Expirée' },
};

@Component({
  selector: 'app-detail-reservation',
  imports: [DatePipe, DecimalPipe, RouterLink, EtatListe, LibellePipe, Statut],
  templateUrl: './detail-reservation.html',
})
export class DetailReservation implements OnInit {
  private readonly reservationService = inject(ReservationService);
  private readonly messages = inject(MessageService);
  protected readonly referentiel = inject(ReferentielService);

  readonly id = input.required({ transform: numberAttribute });

  protected readonly etat = signal<Etat>('chargement');
  protected readonly reservation = signal<Reservation | null>(null);
  protected readonly historique = signal<HistoriqueStatut[]>([]);
  protected readonly envoi = signal(false);

  /** Étapes du parcours affichées en haut de la page : créée, confirmée, retirée. */
  protected readonly etapes = computed<Etape[]>(() => {
    const r = this.reservation();
    if (!r) return [];
    const arret = ARRETS[r.statut];
    const atteinte = arret ? arret.etape : AVANCEMENT[r.statut] ?? 0;
    return LIBELLES_ETAPES.map((e, i) => {
      if (arret && i === arret.etape) return { ...e, libelle: arret.libelle, icone: 'bi-x-lg', etat: 'arret' };
      if (i < atteinte || (!arret && i === atteinte && r.statut === 'TERMINEE')) return { ...e, etat: 'faite' };
      if (!arret && i === atteinte) return { ...e, etat: 'courante' };
      return { ...e, etat: 'a-venir' };
    });
  });

  ngOnInit(): void {
    this.referentiel.chargerPharmacies();
    this.charger();
  }

  protected charger(): void {
    if (!this.reservation()) this.etat.set('chargement');
    forkJoin({
      reservation: this.reservationService.trouver(this.id()),
      historique: this.reservationService.listerHistorique(this.id()),
    }).subscribe({
      next: ({ reservation, historique }) => {
        this.reservation.set(reservation);
        this.historique.set(historique);
        this.etat.set('pret');
      },
      error: () => this.etat.set('erreur'),
    });
  }

  protected total(r: Reservation): number {
    return r.lignes.reduce((somme, l) => somme + l.quantite * l.prixUnitaire, 0);
  }

  protected quantiteTotale(r: Reservation): number {
    return r.lignes.reduce((somme, l) => somme + l.quantite, 0);
  }

  protected async copierCode(code: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(code);
      this.messages.succes('Code de retrait copié.');
    } catch {
      this.messages.erreur('Impossible de copier le code. Notez-le : ' + code);
    }
  }

  protected annuler(): void {
    if (!confirm('Annuler cette réservation ?')) return;
    this.envoi.set(true);
    this.reservationService.annuler(this.id()).subscribe({
      next: () => {
        this.envoi.set(false);
        this.messages.succes('Réservation annulée.');
        this.charger();
      },
      error: () => this.envoi.set(false),
    });
  }
}