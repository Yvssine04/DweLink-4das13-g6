import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Observable } from 'rxjs';
import { Pharmacie } from '../../modeles/pharmacie.modele';
import { Reservation, STATUTS_RESERVATION, StatutReservation } from '../../modeles/reservation.modele';
import { ChoixPharmacie } from '../../partage/choix-pharmacie';
import { Etat, EtatListe } from '../../partage/etat-liste';
import { LibellePipe } from '../../partage/libelle.pipe';
import { MessageService } from '../../partage/message.service';
import { Statut } from '../../partage/statut';
import { ReservationService } from '../../services/reservation.service';

@Component({
  selector: 'app-reservations-pharmacie',
  imports: [DatePipe, DecimalPipe, FormsModule, ChoixPharmacie, EtatListe, LibellePipe, Statut],
  templateUrl: './reservations-pharmacie.html',
})
export class ReservationsPharmacie {
  private readonly reservationService = inject(ReservationService);
  private readonly messages = inject(MessageService);

  protected readonly statuts = STATUTS_RESERVATION;
  protected statut: StatutReservation | '' = 'EN_ATTENTE';
  protected readonly pharmacie = signal<Pharmacie | null>(null);
  protected readonly etat = signal<Etat>('chargement');
  protected readonly reservations = signal<Reservation[]>([]);
  protected readonly envoi = signal(false);
  /** Motifs de refus et codes de retrait saisis, par identifiant de réservation. */
  protected motifs: Record<number, string> = {};
  protected codes: Record<number, string> = {};

  protected choisir(pharmacie: Pharmacie): void {
    this.pharmacie.set(pharmacie);
    this.charger();
  }

  protected charger(): void {
    const pharmacie = this.pharmacie();
    if (!pharmacie) return;
    this.etat.set('chargement');
    this.reservations.set([]);
    this.reservationService.listerPourPharmacie(pharmacie.id, this.statut).subscribe({
      next: (reservations) => {
        if (this.pharmacie()?.id !== pharmacie.id) return;
        this.reservations.set(reservations);
        this.etat.set('pret');
      },
      error: () => this.etat.set('erreur'),
    });
  }

  protected confirmer(r: Reservation): void {
    this.executer(this.reservationService.confirmer(r.id), 'Réservation confirmée. Le patient a reçu son code de retrait.');
  }

  protected refuser(r: Reservation): void {
    this.executer(this.reservationService.refuser(r.id, this.motifs[r.id].trim()), 'Réservation refusée.');
  }

  protected terminer(r: Reservation): void {
    this.executer(this.reservationService.terminer(r.id, this.codes[r.id].trim()), 'Retrait validé.');
  }

  private executer(appel: Observable<Reservation>, texte: string): void {
    this.envoi.set(true);
    appel.subscribe({
      next: () => {
        this.envoi.set(false);
        this.messages.succes(texte);
        this.charger();
      },
      error: () => this.envoi.set(false),
    });
  }
}
