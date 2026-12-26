import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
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

/** Motifs proposés en un clic ; le pharmacien peut toujours écrire le sien. */
const MOTIFS_RAPIDES = ['Rupture de stock', 'Ordonnance obligatoire', 'Pharmacie fermée', 'Quantité trop importante'];

@Component({
  selector: 'app-reservations-pharmacie',
  imports: [DatePipe, DecimalPipe, FormsModule, ChoixPharmacie, EtatListe, LibellePipe, Statut],
  templateUrl: './reservations-pharmacie.html',
})
export class ReservationsPharmacie {
  private readonly reservationService = inject(ReservationService);
  private readonly messages = inject(MessageService);

  protected readonly statuts = STATUTS_RESERVATION;
  protected readonly motifsRapides = MOTIFS_RAPIDES;
  protected readonly pharmacie = signal<Pharmacie | null>(null);
  protected readonly etat = signal<Etat>('chargement');
  /** Toutes les réservations de la pharmacie ; les filtres s'appliquent dans le navigateur. */
  protected readonly toutes = signal<Reservation[]>([]);
  protected readonly envoi = signal(false);
  protected readonly statut = signal<StatutReservation | ''>('EN_ATTENTE');
  protected readonly recherche = signal('');
  /** Réservation dont le formulaire de refus est ouvert. */
  protected readonly refusOuvert = signal<number | null>(null);
  /** Motifs de refus et codes de retrait saisis, par identifiant de réservation. */
  protected motifs: Record<number, string> = {};
  protected codes: Record<number, string> = {};

  protected readonly reservations = computed(() => {
    const texte = this.recherche().trim().toLowerCase();
    return this.toutes()
      .filter((r) => this.statut() === '' || r.statut === this.statut())
      .filter(
        (r) =>
          !texte ||
          ('res-' + r.id).includes(texte) ||
          String(r.patientId) === texte.replace(/\D/g, '') ||
          r.lignes.some((l) => l.nomMedicament.toLowerCase().includes(texte)),
      )
      .sort((a, b) => b.dateCreation.localeCompare(a.dateCreation));
  });
  protected readonly chiffreAffaires = computed(() =>
    this.toutes()
      .filter((r) => r.statut === 'TERMINEE')
      .reduce((somme, r) => somme + this.total(r), 0),
  );

  protected choisir(pharmacie: Pharmacie): void {
    this.pharmacie.set(pharmacie);
    this.charger();
  }

  protected charger(): void {
    const pharmacie = this.pharmacie();
    if (!pharmacie) return;
    if (this.toutes().length === 0) this.etat.set('chargement');
    this.reservationService.listerPourPharmacie(pharmacie.id).subscribe({
      next: (reservations) => {
        if (this.pharmacie()?.id !== pharmacie.id) return;
        this.toutes.set(reservations);
        this.etat.set('pret');
      },
      error: () => this.etat.set('erreur'),
    });
  }

  protected compte(statut: StatutReservation): number {
    return this.toutes().filter((r) => r.statut === statut).length;
  }

  protected total(r: Reservation): number {
    return r.lignes.reduce((somme, l) => somme + l.quantite * l.prixUnitaire, 0);
  }

  /** Temps restant avant une date limite, par exemple « 1 h 35 » ; null si elle est dépassée. */
  protected tempsRestant(limite: string | null): string | null {
    if (!limite) return null;
    const minutes = Math.floor((new Date(limite).getTime() - Date.now()) / 60_000);
    if (minutes <= 0) return null;
    const heures = Math.floor(minutes / 60);
    return heures > 0 ? `${heures} h ${String(minutes % 60).padStart(2, '0')}` : `${minutes} min`;
  }

  protected urgent(limite: string | null): boolean {
    return !!limite && new Date(limite).getTime() - Date.now() < 30 * 60_000;
  }

  protected choisirMotif(id: number, motif: string): void {
    this.motifs[id] = motif;
  }

  protected confirmer(r: Reservation): void {
    this.executer(this.reservationService.confirmer(r.id), 'Réservation confirmée. Le patient a reçu son code de retrait.');
  }

  protected refuser(r: Reservation): void {
    this.executer(this.reservationService.refuser(r.id, this.motifs[r.id].trim()), 'Réservation refusée.');
    this.refusOuvert.set(null);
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