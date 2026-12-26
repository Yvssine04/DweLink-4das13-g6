import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, ElementRef, OnInit, afterNextRender, computed, inject, input, output, signal, viewChild } from '@angular/core';
import { HistoriqueStatut, Reservation, StatutReservation, TypeActeur } from '../../modeles/reservation.modele';
import { ContactPatient } from '../../modeles/utilisateur.modele';
import { IllustrationReservation } from '../../partage/illustration-reservation';
import { LibellePipe } from '../../partage/libelle.pipe';
import { ReferentielService } from '../../partage/referentiel.service';
import { VisuelMedicament } from '../../partage/visuel-medicament';
import { ReservationService } from '../../services/reservation.service';

/** Icône et texte de chaque changement de statut dans l'historique. */
const EVENEMENTS: Record<StatutReservation, { titre: string; icone: string }> = {
  EN_ATTENTE: { titre: 'Demande envoyée', icone: 'bi-send-fill' },
  CONFIRMEE: { titre: 'Réservation confirmée', icone: 'bi-check-lg' },
  TERMINEE: { titre: 'Médicaments retirés', icone: 'bi-bag-check-fill' },
  REFUSEE: { titre: 'Réservation refusée', icone: 'bi-x-lg' },
  ANNULEE: { titre: 'Réservation annulée', icone: 'bi-slash-lg' },
  EXPIREE: { titre: 'Réservation expirée', icone: 'bi-hourglass-bottom' },
};
const ACTEURS: Record<TypeActeur, string> = {
  PATIENT: 'par le patient',
  PHARMACIEN: 'par la pharmacie',
  SYSTEME: 'automatiquement',
};

/** Fenêtre de détails d'une réservation reçue : patient, médicaments et historique. */
@Component({
  selector: 'app-fiche-reservation',
  imports: [DatePipe, DecimalPipe, IllustrationReservation, LibellePipe, VisuelMedicament],
  templateUrl: './fiche-reservation.html',
})
export class FicheReservation implements OnInit {
  private readonly reservationService = inject(ReservationService);
  protected readonly referentiel = inject(ReferentielService);

  readonly reservation = input.required<Reservation>();
  /** undefined pendant le chargement, null si les coordonnées n'ont pas pu être lues. */
  readonly patient = input<ContactPatient | null>();
  readonly fermee = output<void>();

  private readonly fenetre = viewChild.required<ElementRef<HTMLDialogElement>>('fenetre');
  /** null pendant le chargement. */
  protected readonly historique = signal<HistoriqueStatut[] | null>(null);
  protected readonly historiqueEnErreur = signal(false);
  protected readonly evenements = EVENEMENTS;
  protected readonly acteurs = ACTEURS;

  protected readonly total = computed(() =>
    this.reservation().lignes.reduce((somme, l) => somme + l.quantite * l.prixUnitaire, 0),
  );
  protected readonly boites = computed(() => this.reservation().lignes.reduce((somme, l) => somme + l.quantite, 0));
  protected readonly ordonnance = computed(() => this.reservation().lignes.some((l) => l.ordonnanceRequise));

  constructor() {
    afterNextRender(() => this.fenetre().nativeElement.showModal());
  }

  ngOnInit(): void {
    this.reservationService.listerHistorique(this.reservation().id).subscribe({
      next: (historique) => this.historique.set(historique),
      error: () => this.historiqueEnErreur.set(true),
    });
  }

  /** Un clic sur le fond, en dehors de la fiche, ferme la fenêtre. */
  protected cliquer(evenement: MouseEvent): void {
    if (evenement.target === this.fenetre().nativeElement) this.fenetre().nativeElement.close();
  }

  protected initiales({ prenom, nom }: ContactPatient): string {
    return (prenom.charAt(0) + nom.charAt(0)).toUpperCase();
  }
}
