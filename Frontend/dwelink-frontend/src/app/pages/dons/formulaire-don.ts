import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, input, linkedSignal, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { aujourdhui, joursRestants } from '../../partage/dates';
import { LibellePipe } from '../../partage/libelle.pipe';
import { MessageService } from '../../partage/message.service';
import { ReferentielService } from '../../partage/referentiel.service';
import { simplifier } from '../../partage/simplifier';
import { SANS_VISUEL, VisuelMedicament } from '../../partage/visuel-medicament';
import { DonService } from '../../services/don.service';

/** En dessous de ce délai, on prévient le donateur que la pharmacie peut refuser. */
const JOURS_ALERTE = 60;

/** Proposition d'un don à une pharmacie, avec un aperçu qui se remplit pendant la saisie. */
@Component({
  selector: 'app-formulaire-don',
  imports: [DatePipe, FormsModule, RouterLink, LibellePipe, VisuelMedicament],
  templateUrl: './formulaire-don.html',
})
export class FormulaireDon implements OnInit {
  private readonly donService = inject(DonService);
  private readonly messages = inject(MessageService);
  private readonly router = inject(Router);
  private readonly referentiel = inject(ReferentielService);

  /** Pharmacie présélectionnée (paramètre d'URL). */
  readonly pharmacieId = input<string>();

  protected readonly aujourdhui = aujourdhui();
  protected readonly sansVisuel = SANS_VISUEL;
  protected readonly envoi = signal(false);

  protected readonly medicamentId = signal<number | null>(null);
  protected readonly pharmacieChoisie = linkedSignal<number | null>(() => Number(this.pharmacieId()) || null);
  protected readonly quantite = signal<number | null>(1);
  protected readonly datePeremption = signal('');
  protected readonly rechercheMedicament = signal('');
  protected readonly recherchePharmacie = signal('');

  protected readonly medicament = computed(() => this.referentiel.medicamentsActifs().find((m) => m.id === this.medicamentId()));
  protected readonly pharmacie = computed(() => this.referentiel.pharmacies().find((p) => p.id === this.pharmacieChoisie()));
  protected readonly medicamentsTrouves = computed(() => {
    const texte = simplifier(this.rechercheMedicament());
    return this.referentiel.medicamentsActifs().filter((m) => simplifier(m.nomCommercial).includes(texte));
  });
  protected readonly pharmaciesTrouvees = computed(() => {
    const texte = simplifier(this.recherchePharmacie());
    return this.referentiel.pharmacies().filter((p) => simplifier(`${p.nom} ${p.ville}`).includes(texte));
  });
  protected readonly bientotPerime = computed(() => {
    const date = this.datePeremption();
    return !!date && joursRestants(date) < JOURS_ALERTE;
  });
  /** Nombre d'informations déjà données, sur 4. */
  protected readonly remplis = computed(() =>
    [this.medicament(), this.pharmacie(), this.quantite(), this.datePeremption()].filter(Boolean).length);

  ngOnInit(): void {
    this.referentiel.chargerMedicaments();
    this.referentiel.chargerPharmacies();
  }

  protected ajouter(nombre: number): void {
    this.quantite.update((q) => Math.max(1, (q ?? 0) + nombre));
  }

  protected enregistrer(): void {
    const medicamentId = this.medicamentId();
    const pharmacieId = this.pharmacieChoisie();
    const quantite = this.quantite();
    if (medicamentId === null || pharmacieId === null || quantite === null) return;
    this.envoi.set(true);
    this.donService.creer({ medicamentId, pharmacieId, quantite, datePeremption: this.datePeremption() }).subscribe({
      next: (don) => {
        this.messages.succes('Don proposé. La pharmacie est prévenue.');
        void this.router.navigate(['/dons', don.id]);
      },
      error: () => this.envoi.set(false),
    });
  }
}
