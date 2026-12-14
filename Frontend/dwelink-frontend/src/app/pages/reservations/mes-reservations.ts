import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Reservation, STATUTS_RESERVATION, StatutReservation } from '../../modeles/reservation.modele';
import { Etat, EtatListe } from '../../partage/etat-liste';
import { LibellePipe } from '../../partage/libelle.pipe';
import { ReferentielService } from '../../partage/referentiel.service';
import { Statut } from '../../partage/statut';
import { ReservationService } from '../../services/reservation.service';

@Component({
  selector: 'app-mes-reservations',
  imports: [DatePipe, FormsModule, RouterLink, EtatListe, LibellePipe, Statut],
  template: `
    <div class="titre-page">
      <h1>Mes réservations</h1>
      <a routerLink="/reservations/nouvelle" class="bouton">Réserver</a>
    </div>
    <div class="ligne-formulaire">
      <label>Statut
        <select [(ngModel)]="statut" (ngModelChange)="charger()">
          <option value="">Tous</option>
          @for (s of statuts; track s) { <option [value]="s">{{ s | libelle }}</option> }
        </select>
      </label>
    </div>
    <app-etat-liste [etat]="etat()" [vide]="reservations().length === 0" messageVide="Aucune réservation." (reessayer)="charger()" />
    <div class="grille">
      @for (r of reservations(); track r.id) {
        <article class="carte">
          <h2><a [routerLink]="['/reservations', r.id]">{{ r.reference }}</a></h2>
          <app-statut [valeur]="r.statut" />
          <p>{{ referentiel.nomPharmacie(r.pharmacieId) }}</p>
          <p class="discret">{{ r.lignes.length }} médicament(s), le {{ r.dateCreation | date: 'd MMMM y' }}</p>
        </article>
      }
    </div>
  `,
})
export class MesReservations implements OnInit {
  private readonly reservationService = inject(ReservationService);
  protected readonly referentiel = inject(ReferentielService);

  protected readonly statuts = STATUTS_RESERVATION;
  protected statut: StatutReservation | '' = '';
  protected readonly etat = signal<Etat>('chargement');
  protected readonly reservations = signal<Reservation[]>([]);

  ngOnInit(): void {
    this.referentiel.chargerPharmacies();
    this.charger();
  }

  protected charger(): void {
    this.etat.set('chargement');
    this.reservations.set([]);
    this.reservationService.listerMesReservations(this.statut).subscribe({
      next: (reservations) => {
        this.reservations.set(reservations);
        this.etat.set('pret');
      },
      error: () => this.etat.set('erreur'),
    });
  }
}
