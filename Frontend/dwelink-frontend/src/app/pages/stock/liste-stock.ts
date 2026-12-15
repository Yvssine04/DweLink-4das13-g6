import { DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Pharmacie } from '../../modeles/pharmacie.modele';
import { ArticleStock } from '../../modeles/stock.modele';
import { ChoixPharmacie } from '../../partage/choix-pharmacie';
import { Etat, EtatListe } from '../../partage/etat-liste';
import { MessageService } from '../../partage/message.service';
import { ReferentielService } from '../../partage/referentiel.service';
import { StockService } from '../../services/stock.service';

interface FormulaireArticle {
  medicamentId: number | null;
  seuilMinimal: number | null;
  prixVente: number | null;
}

const ARTICLE_VIDE: FormulaireArticle = { medicamentId: null, seuilMinimal: 10, prixVente: null };

@Component({
  selector: 'app-liste-stock',
  imports: [DecimalPipe, FormsModule, RouterLink, ChoixPharmacie, EtatListe],
  templateUrl: './liste-stock.html',
})
export class ListeStock {
  private readonly stockService = inject(StockService);
  private readonly messages = inject(MessageService);
  protected readonly referentiel = inject(ReferentielService);

  protected readonly pharmacie = signal<Pharmacie | null>(null);
  protected readonly etat = signal<Etat>('chargement');
  protected readonly articles = signal<ArticleStock[]>([]);
  protected readonly faiblesSeulement = signal(false);
  protected readonly articlesAffiches = computed(() =>
    this.faiblesSeulement() ? this.articles().filter((a) => a.estFaible) : this.articles(),
  );
  protected readonly nombreFaibles = computed(() => this.articles().filter((a) => a.estFaible).length);
  protected readonly formulaire = signal<FormulaireArticle>({ ...ARTICLE_VIDE });
  protected readonly envoi = signal(false);

  constructor() {
    this.referentiel.chargerMedicaments();
  }

  protected choisir(pharmacie: Pharmacie): void {
    this.pharmacie.set(pharmacie);
    this.charger(pharmacie.id);
  }

  protected charger(pharmacieId: number): void {
    this.etat.set('chargement');
    this.articles.set([]);
    this.stockService.lister(pharmacieId).subscribe({
      next: (articles) => {
        if (this.pharmacie()?.id !== pharmacieId) return;
        this.articles.set(articles);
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
      next: () => {
        this.envoi.set(false);
        this.formulaire.set({ ...ARTICLE_VIDE });
        this.messages.succes('Médicament ajouté au stock. Enregistrez maintenant un lot.');
        this.charger(pharmacieId);
      },
      error: () => this.envoi.set(false),
    });
  }
}
