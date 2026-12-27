import { DecimalPipe } from '@angular/common';
import { Component, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Pharmacie } from '../../modeles/pharmacie.modele';
import { ArticleStock } from '../../modeles/stock.modele';
import { ChoixPharmacie } from '../../partage/choix-pharmacie';
import { joursRestants } from '../../partage/dates';
import { Etat, EtatListe } from '../../partage/etat-liste';
import { JaugeStock } from '../../partage/jauge-stock';
import { MessageService } from '../../partage/message.service';
import { ReferentielService } from '../../partage/referentiel.service';
import { simplifier } from '../../partage/simplifier';
import { plusRecentsDabord } from '../../partage/tri';
import { VisuelMedicament } from '../../partage/visuel-medicament';
import { StockService } from '../../services/stock.service';

interface FormulaireArticle {
  medicamentId: number | null;
  seuilMinimal: number | null;
  prixVente: number | null;
}

type Filtre = 'tous' | 'faible' | 'peremption';

/** Une péremption est « proche » à partir de 90 jours. */
const JOURS_ALERTE = 90;

const ARTICLE_VIDE: FormulaireArticle = { medicamentId: null, seuilMinimal: 10, prixVente: null };

@Component({
  selector: 'app-liste-stock',
  imports: [DecimalPipe, FormsModule, RouterLink, ChoixPharmacie, EtatListe, JaugeStock, VisuelMedicament],
  templateUrl: './liste-stock.html',
})
export class ListeStock {
  private readonly stockService = inject(StockService);
  private readonly router = inject(Router);
  private readonly messages = inject(MessageService);
  protected readonly referentiel = inject(ReferentielService);

  protected readonly pharmacie = signal<Pharmacie | null>(null);
  protected readonly etat = signal<Etat>('chargement');
  protected readonly articles = signal<ArticleStock[]>([]);
  protected readonly joursAlerte = JOURS_ALERTE;
  /** Filtre choisi, gardé dans l'URL pour que le menu puisse l'ouvrir directement. */
  readonly filtre = input<Filtre, Filtre | undefined>('tous', { transform: (f) => f ?? 'tous' });
  protected readonly recherche = signal('');
  /** Vrai si le formulaire d'ajout est ouvert. */
  protected readonly ajout = signal(false);

  /** Articles avec le nombre de jours avant la première péremption (null sans lot rempli). */
  private readonly suivis = computed(() =>
    this.articles().map((a) => {
      const jours = a.lots.filter((l) => l.quantite > 0).map((l) => joursRestants(l.datePeremption));
      return { ...a, jours: jours.length > 0 ? Math.min(...jours) : null };
    }),
  );
  protected readonly nombreFaibles = computed(() => this.articles().filter((a) => a.estFaible).length);
  protected readonly nombrePeremptions = computed(() => this.suivis().filter((a) => a.jours !== null && a.jours <= JOURS_ALERTE).length);
  protected readonly valeur = computed(() => this.articles().reduce((somme, a) => somme + a.quantiteDisponible * a.prixVente, 0));
  protected readonly affiches = computed(() => {
    const filtre = this.filtre();
    const recherche = simplifier(this.recherche());
    return this.suivis().filter(
      (a) =>
        (filtre !== 'faible' || a.estFaible) &&
        (filtre !== 'peremption' || (a.jours !== null && a.jours <= JOURS_ALERTE)) &&
        simplifier([this.referentiel.nomMedicament(a.medicamentId), ...a.lots.map((l) => l.numeroLot)].join(' ')).includes(recherche),
    );
  });
  /** Un médicament ne peut être qu'une fois dans le stock d'une pharmacie. */
  protected readonly ajoutables = computed(() => {
    const presents = new Set(this.articles().map((a) => a.medicamentId));
    return this.referentiel.medicamentsActifs().filter((m) => !presents.has(m.id));
  });
  protected readonly formulaire = signal<FormulaireArticle>({ ...ARTICLE_VIDE });
  protected readonly envoi = signal(false);

  constructor() {
    this.referentiel.chargerMedicaments();
  }

  protected choisir(pharmacie: Pharmacie): void {
    this.pharmacie.set(pharmacie);
    this.recherche.set('');
    this.charger(pharmacie.id);
  }

  protected filtrer(filtre: Filtre): void {
    void this.router.navigate([], { queryParams: { filtre: filtre === 'tous' ? null : filtre }, replaceUrl: true, scroll: 'manual' });
  }

  protected charger(pharmacieId: number): void {
    this.etat.set('chargement');
    this.articles.set([]);
    this.stockService.lister(pharmacieId).subscribe({
      next: (articles) => {
        if (this.pharmacie()?.id !== pharmacieId) return;
        this.articles.set(plusRecentsDabord(articles));
        this.etat.set('pret');
      },
      error: () => this.etat.set('erreur'),
    });
  }

  protected creer(pharmacieId: number): void {
    const { medicamentId, seuilMinimal, prixVente } = this.formulaire();
    if (medicamentId === null || seuilMinimal === null || prixVente === null) return;
    this.envoi.set(true);
    this.stockService.creer({ pharmacieId, medicamentId, seuilMinimal, prixVente }).subscribe({
      next: (article) => {
        this.envoi.set(false);
        this.formulaire.set({ ...ARTICLE_VIDE });
        this.ajout.set(false);
        this.messages.succes('Médicament ajouté au stock. Enregistrez maintenant un lot.');
        void this.router.navigate(['/pharmacien/stock', article.id], { queryParams: { action: 'lot' } });
      },
      error: () => this.envoi.set(false),
    });
  }
}
