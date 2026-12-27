import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Observable, catchError, from, map, mergeMap, of } from 'rxjs';
import { Pharmacie } from '../../modeles/pharmacie.modele';
import { Reservation, STATUTS_RESERVATION, StatutReservation } from '../../modeles/reservation.modele';
import { ContactPatient } from '../../modeles/utilisateur.modele';
import { ChoixPharmacie } from '../../partage/choix-pharmacie';
import { Etat, EtatListe } from '../../partage/etat-liste';
import { IllustrationReservation } from '../../partage/illustration-reservation';
import { LibellePipe } from '../../partage/libelle.pipe';
import { MessageService } from '../../partage/message.service';
import { ReferentielService } from '../../partage/referentiel.service';
import { ResumePharmacieService } from '../../partage/resume-pharmacie.service';
import { plusRecentsDabord } from '../../partage/tri';
import { VisuelMedicament } from '../../partage/visuel-medicament';
import { ReservationService } from '../../services/reservation.service';
import { FicheReservation } from './fiche-reservation';

/** Motifs proposés en un clic ; le pharmacien peut toujours écrire le sien. */
const MOTIFS_RAPIDES = ['Rupture de stock', 'Ordonnance obligatoire', 'Pharmacie fermée', 'Quantité trop importante'];

/** Dernière étape des réservations qui n'aboutissent pas. */
const FINS: Partial<Record<StatutReservation, { titre: string; icone: string }>> = {
  REFUSEE: { titre: 'Refusée', icone: 'bi-x-lg' },
  ANNULEE: { titre: 'Annulée', icone: 'bi-slash-lg' },
  EXPIREE: { titre: 'Expirée', icone: 'bi-hourglass-bottom' },
};

@Component({
  selector: 'app-reservations-pharmacie',
  imports: [DatePipe, DecimalPipe, FormsModule, ChoixPharmacie, EtatListe, FicheReservation, IllustrationReservation, LibellePipe, VisuelMedicament],
  templateUrl: './reservations-pharmacie.html',
})
export class ReservationsPharmacie {
  private readonly reservationService = inject(ReservationService);
  private readonly router = inject(Router);
  private readonly resume = inject(ResumePharmacieService);
  private readonly messages = inject(MessageService);

  protected readonly referentiel = inject(ReferentielService);

  protected readonly statuts = STATUTS_RESERVATION;
  protected readonly motifsRapides = MOTIFS_RAPIDES;
  protected readonly pharmacie = signal<Pharmacie | null>(null);
  protected readonly etat = signal<Etat>('chargement');
  /** Toutes les réservations de la pharmacie ; les filtres s'appliquent dans le navigateur. */
  protected readonly toutes = signal<Reservation[]>([]);
  protected readonly envoi = signal(false);
  /** Coordonnées par numéro de patient ; null si elles n'ont pas pu être lues. */
  protected readonly patients = signal<Record<number, ContactPatient | null>>({});
  /** Réservation montrée dans la fenêtre de détails. */
  protected readonly ouverte = signal<Reservation | null>(null);
  /** Filtre gardé dans l'URL, pour que le menu puisse l'ouvrir directement ; « TOUTES » les montre toutes. */
  readonly filtre = input<string>(undefined, { alias: 'statut' });
  protected readonly statut = computed<StatutReservation | ''>(() => {
    const filtre = this.filtre();
    if (filtre === 'TOUTES') return '';
    return STATUTS_RESERVATION.find((s) => s === filtre) ?? 'EN_ATTENTE';
  });
  protected readonly recherche = signal('');
  /** Réservation dont le formulaire de refus est ouvert. */
  protected readonly refusOuvert = signal<number | null>(null);
  /** Motifs de refus et codes de retrait saisis, par identifiant de réservation. */
  protected motifs: Record<number, string> = {};
  protected codes: Record<number, string> = {};

  protected readonly reservations = computed(() => {
    const texte = this.recherche().trim().toLowerCase();
    const trouvees = this.toutes()
      .filter((r) => this.statut() === '' || r.statut === this.statut())
      .filter(
        (r) =>
          !texte ||
          ('res-' + r.id).includes(texte) ||
          String(r.patientId) === texte.replace(/\D/g, '') ||
          this.nomPatient(r).toLowerCase().includes(texte) ||
          r.lignes.some((l) => l.nomMedicament.toLowerCase().includes(texte)),
      );
    return plusRecentsDabord(trouvees, 'dateCreation');
  });
  protected readonly chiffreAffaires = computed(() =>
    this.toutes()
      .filter((r) => r.statut === 'TERMINEE')
      .reduce((somme, r) => somme + this.total(r), 0),
  );

  constructor() {
    this.referentiel.chargerMedicaments();
  }

  protected filtrer(statut: StatutReservation | ''): void {
    void this.router.navigate([], { queryParams: { statut: statut || 'TOUTES' }, replaceUrl: true, scroll: 'manual' });
  }

  /** Étapes de la réservation ; une réservation refusée, annulée ou expirée s'arrête à la deuxième. */
  protected etapes(r: Reservation): { titre: string; icone: string; faite: boolean }[] {
    const demandee = { titre: 'Demandée', icone: 'bi-send-fill', faite: true };
    const fin = FINS[r.statut];
    if (fin) return [demandee, { ...fin, faite: true }];
    return [
      demandee,
      { titre: 'Confirmée', icone: 'bi-check-lg', faite: r.statut !== 'EN_ATTENTE' },
      { titre: 'Retirée', icone: 'bi-bag-check-fill', faite: r.statut === 'TERMINEE' },
    ];
  }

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
        this.chargerPatients(reservations);
      },
      error: () => this.etat.set('erreur'),
    });
  }

  /** Une seule demande par patient, quatre à la fois au plus. */
  private chargerPatients(reservations: Reservation[]): void {
    const parPatient = new Map(reservations.filter((r) => !this.patients()[r.patientId]).map((r) => [r.patientId, r]));
    from(parPatient.values())
      .pipe(
        mergeMap(
          (r) =>
            this.reservationService.trouverPatient(r.id).pipe(
              catchError(() => of(null)),
              map((contact) => ({ [r.patientId]: contact })),
            ),
          4,
        ),
      )
      .subscribe((contact) => this.patients.update((patients) => ({ ...patients, ...contact })));
  }

  protected nomPatient(r: Reservation): string {
    const contact = this.patients()[r.patientId];
    return contact ? `${contact.prenom} ${contact.nom}` : `Patient n° ${r.patientId}`;
  }

  protected ouvrir(r: Reservation): void {
    this.ouverte.set(r);
    if (!this.patients()[r.patientId]) this.chargerPatients([r]);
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
        this.resume.actualiser();
        this.charger();
      },
      error: () => this.envoi.set(false),
    });
  }
}