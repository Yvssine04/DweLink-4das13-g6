import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, OnInit, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import {
  ArticleStock, ArticleStockModification, Lot, Mouvement, MouvementRequete, OrigineLot, StatutLot,
} from '../../modeles/stock.modele';
import { aujourdhui } from '../../partage/dates';
import { Etat, EtatListe } from '../../partage/etat-liste';
import { LibellePipe } from '../../partage/libelle.pipe';
import { MessageService } from '../../partage/message.service';
import { ReferentielService } from '../../partage/referentiel.service';
import { Statut } from '../../partage/statut';
import { StockService } from '../../services/stock.service';

interface FormulaireLot {
  numeroLot: string;
  datePeremption: string;
  quantite: number | null;
  origine: OrigineLot;
}

interface FormulaireMouvement {
  type: MouvementRequete['type'];
  quantite: number | null;
  lotId: string | null;
  motif: string;
}

const LOT_VIDE: FormulaireLot = { numeroLot: '', datePeremption: '', quantite: null, origine: 'ACHAT' };
const MOUVEMENT_VIDE: FormulaireMouvement = { type: 'SORTIE', quantite: null, lotId: null, motif: '' };

@Component({
  selector: 'app-detail-article',
  imports: [DatePipe, DecimalPipe, FormsModule, RouterLink, EtatListe, LibellePipe, Statut],
  templateUrl: './detail-article.html',
})
export class DetailArticle implements OnInit {
  private readonly stockService = inject(StockService);
  private readonly messages = inject(MessageService);
  private readonly router = inject(Router);
  protected readonly referentiel = inject(ReferentielService);

  readonly id = input.required<string>();

  protected readonly aujourdhui = aujourdhui();
  protected readonly etat = signal<Etat>('chargement');
  protected readonly article = signal<ArticleStock | null>(null);
  protected readonly mouvements = signal<Mouvement[]>([]);
  protected readonly modification = signal<ArticleStockModification>({ seuilMinimal: null, prixVente: null });
  protected readonly lot = signal<FormulaireLot>({ ...LOT_VIDE });
  protected readonly mouvement = signal<FormulaireMouvement>({ ...MOUVEMENT_VIDE });
  protected readonly envoi = signal(false);

  ngOnInit(): void {
    this.referentiel.chargerMedicaments();
    this.charger();
  }

  protected charger(): void {
    if (!this.article()) this.etat.set('chargement');
    forkJoin({
      article: this.stockService.trouver(this.id()),
      mouvements: this.stockService.listerMouvements(this.id()),
    }).subscribe({
      next: ({ article, mouvements }) => {
        this.article.set(article);
        this.mouvements.set(mouvements);
        this.modification.set({ seuilMinimal: article.seuilMinimal, prixVente: article.prixVente });
        this.etat.set('pret');
      },
      error: () => this.etat.set('erreur'),
    });
  }

  protected modifier(): void {
    this.envoi.set(true);
    this.stockService.modifier(this.id(), this.modification()).subscribe({
      next: () => this.reussir('Article modifié.'),
      error: () => this.envoi.set(false),
    });
  }

  protected ajouterLot(): void {
    const { quantite, ...reste } = this.lot();
    if (quantite === null) return;
    this.envoi.set(true);
    this.stockService.ajouterLot(this.id(), { quantite, ...reste }).subscribe({
      next: () => {
        this.lot.set({ ...LOT_VIDE });
        this.reussir('Lot enregistré.');
      },
      error: () => this.envoi.set(false),
    });
  }

  protected enregistrerMouvement(): void {
    const { type, quantite, lotId, motif } = this.mouvement();
    if (quantite === null) return;
    this.envoi.set(true);
    const requete: MouvementRequete = {
      type, quantite, lotId: type === 'AJUSTEMENT' ? lotId : null, motif: motif || null,
    };
    this.stockService.enregistrerMouvement(this.id(), requete).subscribe({
      next: () => {
        this.mouvement.set({ ...MOUVEMENT_VIDE });
        this.reussir(type === 'SORTIE' ? 'Vente enregistrée.' : 'Ajustement enregistré.');
      },
      error: () => this.envoi.set(false),
    });
  }

  protected changerStatutLot(lot: Lot, statut: StatutLot): void {
    this.stockService.changerStatutLot(lot.id, statut).subscribe({
      next: () => this.reussir(statut === 'BLOQUE' ? 'Lot bloqué.' : 'Lot débloqué.'),
      error: () => {},
    });
  }

  protected supprimer(): void {
    if (!confirm('Retirer ce médicament du stock, avec tous ses lots ?')) return;
    this.stockService.supprimer(this.id()).subscribe({
      next: () => {
        this.messages.succes('Médicament retiré du stock.');
        void this.router.navigate(['/pharmacien/stock']);
      },
      error: () => {},
    });
  }

  private reussir(texte: string): void {
    this.envoi.set(false);
    this.messages.succes(texte);
    this.charger();
  }
}
