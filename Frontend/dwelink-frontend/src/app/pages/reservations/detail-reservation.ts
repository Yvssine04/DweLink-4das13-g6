import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, OnInit, inject, input, numberAttribute, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { HistoriqueStatut, Reservation } from '../../modeles/reservation.modele';
import { Etat, EtatListe } from '../../partage/etat-liste';
import { LibellePipe } from '../../partage/libelle.pipe';
import { MessageService } from '../../partage/message.service';
import { ReferentielService } from '../../partage/referentiel.service';
import { Statut } from '../../partage/statut';
import { ReservationService } from '../../services/reservation.service';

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
