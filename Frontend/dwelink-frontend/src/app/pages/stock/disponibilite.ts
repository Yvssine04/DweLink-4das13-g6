import { DecimalPipe } from '@angular/common';
import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Disponibilite } from '../../modeles/stock.modele';
import { ChoixPosition, POSITION_VIDE, Position, positionComplete } from '../../partage/choix-position';
import { Etat, EtatListe } from '../../partage/etat-liste';
import { LibellePipe } from '../../partage/libelle.pipe';
import { ReferentielService } from '../../partage/referentiel.service';
import { simplifier } from '../../partage/simplifier';
import { ICONES_FORMES, VisuelMedicament } from '../../partage/visuel-medicament';
import { AuthentificationService } from '../../securite/authentification.service';
import { StockService } from '../../services/stock.service';

const NOMBRE_DE_SUGGESTIONS = 8;

/** La recherche se lance dès que le médicament et la position sont choisis. */
@Component({
  selector: 'app-recherche-disponibilite',
  imports: [ChoixPosition, DecimalPipe, EtatListe, FormsModule, LibellePipe, RouterLink, VisuelMedicament],
  templateUrl: './disponibilite.html',
})
export class RechercheDisponibilite implements OnInit {
  private readonly stockService = inject(StockService);
  private readonly referentiel = inject(ReferentielService);
  protected readonly authentification = inject(AuthentificationService);
  private derniereRecherche = 0;

  /** Médicament présélectionné (paramètre d'URL). */
  readonly medicamentId = input<string>();

  protected readonly icones = ICONES_FORMES;
  protected readonly complete = positionComplete;
  protected readonly recherche = signal('');
  protected readonly medicament = signal<number | null>(null);
  protected readonly position = signal<Position>(POSITION_VIDE);
  protected readonly etat = signal<Etat | null>(null);
  protected readonly resultats = signal<Disponibilite[]>([]);
  protected readonly tri = signal<'distance' | 'prix'>('distance');

  protected readonly choisi = computed(() => this.referentiel.medicamentsActifs().find((m) => m.id === this.medicament()));
  protected readonly suggestions = computed(() => {
    const recherche = simplifier(this.recherche());
    return this.referentiel
      .medicamentsActifs()
      .filter((m) => simplifier([m.nomCommercial, ...m.compositions.map((c) => c.nomDci)].join(' ')).includes(recherche))
      .slice(0, NOMBRE_DE_SUGGESTIONS);
  });
  protected readonly prixMinimum = computed(() => Math.min(...this.resultats().map((r) => r.prixVente)));
  protected readonly tries = computed(() =>
    [...this.resultats()].sort((a, b) =>
      this.tri() === 'prix' ? a.prixVente - b.prixVente || a.distanceKm - b.distanceKm : a.distanceKm - b.distanceKm,
    ),
  );

  ngOnInit(): void {
    this.medicament.set(Number(this.medicamentId()) || null);
    this.referentiel.chargerMedicaments();
  }

  protected choisir(id: number): void {
    this.medicament.set(id);
    this.recherche.set('');
    this.rechercher();
  }

  protected changerMedicament(): void {
    this.derniereRecherche++;
    this.medicament.set(null);
    this.etat.set(null);
    this.resultats.set([]);
  }

  protected rechercher(): void {
    const medicament = this.medicament();
    const p = this.position();
    if (medicament === null || !positionComplete(p)) return;
    const numero = ++this.derniereRecherche;
    this.etat.set('chargement');
    this.resultats.set([]);
    this.stockService.rechercherDisponibilite(medicament, p.lat, p.lng, p.rayonKm).subscribe({
      next: (resultats) => {
        // Seule la réponse à la dernière recherche compte
        if (numero !== this.derniereRecherche) return;
        this.resultats.set(resultats);
        this.etat.set('pret');
      },
      error: () => {
        if (numero === this.derniereRecherche) this.etat.set('erreur');
      },
    });
  }
}
