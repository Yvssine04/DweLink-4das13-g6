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

/** Longueur d'un nom libre, comme dans donation-service. */
const NOM_MIN = 2;
const NOM_MAX = 120;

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
  /** Vrai si le donateur écrit lui-même le nom, faute de trouver le médicament dans la liste. */
  protected readonly horsListe = signal(false);
  protected readonly nomLibre = signal('');
  protected readonly nomMax = NOM_MAX;
  protected readonly pharmacieChoisie = linkedSignal<number | null>(() => Number(this.pharmacieId()) || null);
  protected readonly quantite = signal<number | null>(1);
  protected readonly datePeremption = signal('');
  protected readonly rechercheMedicament = signal('');
  protected readonly recherchePharmacie = signal('');

  protected readonly medicament = computed(() => this.referentiel.medicamentsActifs().find((m) => m.id === this.medicamentId()));
  /** Nom du médicament choisi ou écrit ; null tant qu'il manque ou qu'il est trop court. */
  protected readonly nomMedicament = computed(() => {
    if (!this.horsListe()) return this.medicament()?.nomCommercial ?? null;
    const nom = this.nomLibre().trim();
    return nom.length >= NOM_MIN && nom.length <= NOM_MAX ? nom : null;
  });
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
    [this.nomMedicament(), this.pharmacie(), this.quantite(), this.datePeremption()].filter(Boolean).length);

  ngOnInit(): void {
    this.referentiel.chargerMedicaments();
    this.referentiel.chargerPharmacies();
  }

  /** Un médicament de la liste ou un nom libre, jamais les deux : changer de mode efface l'autre choix. */
  protected ecrireLeNom(horsListe: boolean): void {
    this.horsListe.set(horsListe);
    this.medicamentId.set(null);
    this.nomLibre.set('');
  }

  protected ajouter(nombre: number): void {
    this.quantite.update((q) => Math.max(1, (q ?? 0) + nombre));
  }

  protected enregistrer(): void {
    const horsListe = this.horsListe();
    const nom = this.nomMedicament();
    const pharmacieId = this.pharmacieChoisie();
    const quantite = this.quantite();
    if (nom === null || pharmacieId === null || quantite === null) return;
    this.envoi.set(true);
    this.donService.creer({
      medicamentId: horsListe ? null : this.medicamentId(),
      nomMedicament: horsListe ? nom : null,
      pharmacieId, quantite, datePeremption: this.datePeremption(),
    }).subscribe({
      next: (don) => {
        this.messages.succes('Don proposé. La pharmacie est prévenue.');
        void this.router.navigate(['/dons', don.id]);
      },
      error: () => this.envoi.set(false),
    });
  }
}
