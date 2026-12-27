import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Don, STATUTS_DON, StatutDon } from '../../modeles/don.modele';
import { Etat, EtatListe } from '../../partage/etat-liste';
import { LibellePipe } from '../../partage/libelle.pipe';
import { ReferentielService } from '../../partage/referentiel.service';
import { simplifier } from '../../partage/simplifier';
import { Statut } from '../../partage/statut';
import { plusRecentsDabord } from '../../partage/tri';
import { SANS_VISUEL, VisuelMedicament } from '../../partage/visuel-medicament';
import { DonService } from '../../services/don.service';
import { boitesRemises, etapesDon, messageDon, refuseAuControle } from './avancement-don';

@Component({
  selector: 'app-mes-dons',
  imports: [DatePipe, FormsModule, RouterLink, EtatListe, LibellePipe, Statut, VisuelMedicament],
  templateUrl: './mes-dons.html',
})
export class MesDons implements OnInit {
  private readonly donService = inject(DonService);
  protected readonly referentiel = inject(ReferentielService);

  protected readonly statuts = STATUTS_DON;
  protected readonly sansVisuel = SANS_VISUEL;
  protected readonly etapes = etapesDon;
  protected readonly message = messageDon;

  protected readonly etat = signal<Etat>('chargement');
  /** Du plus récent au plus ancien. */
  protected readonly dons = signal<Don[]>([]);
  protected readonly statut = signal<StatutDon | ''>('');
  protected readonly recherche = signal('');

  protected readonly aDeposer = computed(() => this.dons().filter((d) => d.statut === 'ACCEPTE' && !refuseAuControle(d)).length);
  protected readonly totalRemises = computed(() => this.dons().reduce((somme, d) => somme + boitesRemises(d), 0));
  protected readonly visibles = computed(() => {
    const statut = this.statut();
    const texte = simplifier(this.recherche());
    return this.dons().filter((d) =>
      (!statut || d.statut === statut)
      && simplifier(`${this.referentiel.nomMedicament(d.medicamentId)} ${this.referentiel.nomPharmacie(d.pharmacieId)}`).includes(texte));
  });

  ngOnInit(): void {
    this.referentiel.chargerMedicaments();
    this.referentiel.chargerPharmacies();
    this.charger();
  }

  protected charger(): void {
    this.etat.set('chargement');
    this.donService.listerMesDons().subscribe({
      next: (dons) => {
        this.dons.set(plusRecentsDabord(dons));
        this.etat.set('pret');
      },
      error: () => this.etat.set('erreur'),
    });
  }

  protected compte(statut: StatutDon): number {
    return this.dons().filter((d) => d.statut === statut).length;
  }
}
