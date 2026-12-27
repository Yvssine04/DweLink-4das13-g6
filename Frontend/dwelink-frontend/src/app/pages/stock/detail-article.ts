import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import {
  ArticleStock, ArticleStockModification, Lot, Mouvement, MouvementRequete, OrigineLot, StatutLot, TypeMouvement,
} from '../../modeles/stock.modele';
import { aujourdhui, joursRestants } from '../../partage/dates';
import { Etat, EtatListe } from '../../partage/etat-liste';
import { JaugeStock } from '../../partage/jauge-stock';
import { LibellePipe } from '../../partage/libelle.pipe';
import { MessageService } from '../../partage/message.service';
import { ReferentielService } from '../../partage/referentiel.service';
import { ResumePharmacieService } from '../../partage/resume-pharmacie.service';
import { Statut } from '../../partage/statut';
import { plusRecentsDabord } from '../../partage/tri';
import { VisuelMedicament } from '../../partage/visuel-medicament';
import { StockService } from '../../services/stock.service';

interface FormulaireLot {
  numeroLot: string;
  datePeremption: string;
  quantite: number | null;
  origine: OrigineLot;
}

type Action = 'vente' | 'lot' | 'comptage' | 'reglages';

const LOT_VIDE: FormulaireLot = { numeroLot: '', datePeremption: '', quantite: null, origine: 'ACHAT' };
const VENTE_VIDE: { quantite: number | null; motif: string } = { quantite: 1, motif: '' };
/** reel : nombre de boîtes comptées dans le lot. */
const COMPTAGE_VIDE: { lotId: string | null; reel: number | null; motif: string } = { lotId: null, reel: null, motif: '' };

const ACTIONS: { id: Action; icone: string; classe: string; titre: string; detail: string }[] = [
  { id: 'vente', icone: 'bi-cart-check-fill', classe: 'tuile-verte', titre: 'Vendre', detail: 'Sortir des boîtes' },
  { id: 'lot', icone: 'bi-box-arrow-in-down', classe: 'tuile-bleue', titre: 'Recevoir', detail: 'Nouveau lot' },
  { id: 'comptage', icone: 'bi-clipboard-check', classe: 'tuile-sombre', titre: 'Corriger', detail: 'Après un comptage' },
  { id: 'reglages', icone: 'bi-sliders', classe: 'tuile-orange', titre: 'Régler', detail: 'Prix et seuil' },
];

const ICONES_MOUVEMENTS: Record<TypeMouvement, string> = {
  ENTREE: 'bi-box-arrow-in-down', SORTIE: 'bi-cart-check', RESERVATION: 'bi-bag-check', AJUSTEMENT: 'bi-clipboard-check',
  LIBERATION: 'bi-arrow-counterclockwise',};

@Component({
  selector: 'app-detail-article',
  imports: [DatePipe, DecimalPipe, FormsModule, RouterLink, EtatListe, JaugeStock, LibellePipe, Statut, VisuelMedicament],
  templateUrl: './detail-article.html',
})
export class DetailArticle implements OnInit {
  private readonly stockService = inject(StockService);
  private readonly resume = inject(ResumePharmacieService);
  private readonly messages = inject(MessageService);
  private readonly router = inject(Router);
  protected readonly referentiel = inject(ReferentielService);

  readonly id = input.required<string>();
  /** Action ouverte à l'arrivée (paramètre d'URL). */
  readonly ouvrir = input<Action | undefined>(undefined, { alias: 'action' });

  protected readonly actions = ACTIONS;
  protected readonly iconesMouvements = ICONES_MOUVEMENTS;
  protected readonly action = signal<Action>('vente');
  protected readonly confirmerRetrait = signal(false);
  protected readonly toutHistorique = signal(false);

  protected readonly aujourdhui = aujourdhui();
  protected readonly etat = signal<Etat>('chargement');
  protected readonly article = signal<ArticleStock | null>(null);
  protected readonly mouvements = signal<Mouvement[]>([]);
  protected readonly modification = signal<ArticleStockModification>({ seuilMinimal: null, prixVente: null });
  protected readonly lot = signal<FormulaireLot>({ ...LOT_VIDE });
  protected readonly vente = signal(VENTE_VIDE);
  protected readonly comptage = signal(COMPTAGE_VIDE);
  protected readonly envoi = signal(false);

  /** Lots du dernier reçu au plus ancien ; la date de réception est celle du mouvement d'entrée. */
  protected readonly lots = computed(() => {
    const entrees = new Map(this.mouvements().filter((m) => m.type === 'ENTREE').map((m) => [m.lotId, m.dateMouvement]));
    const lots = (this.article()?.lots ?? []).map((l) => {
      const jours = joursRestants(l.datePeremption);
      return { ...l, jours, dateEntree: entrees.get(l.id), urgence: l.estPerime ? 'perime' : jours <= 90 ? 'proche' : 'ok' };
    });
    return plusRecentsDabord(lots, 'dateEntree');
  });
  protected readonly reservees = computed(() => this.lots().reduce((somme, l) => somme + l.quantiteReservee, 0));
  protected readonly lotCompte = computed(() => this.lots().find((l) => l.id === this.comptage().lotId));
  protected readonly ecart = computed(() => {
    const reel = this.comptage().reel;
    const lot = this.lotCompte();
    return lot && reel !== null ? reel - lot.quantite : 0;
  });

  ngOnInit(): void {
    const action = this.ouvrir();
    if (action && ACTIONS.some((a) => a.id === action)) this.action.set(action);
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
        // Rien à vendre : on propose d'abord d'enregistrer un lot
        if (!this.article() && !this.ouvrir() && article.quantiteDisponible === 0) this.action.set('lot');
        this.article.set(article);
        this.mouvements.set(plusRecentsDabord(mouvements, 'dateMouvement'));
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

  protected ajouterBoites(nombre: number): void {
    this.vente.update((v) => ({ ...v, quantite: (v.quantite ?? 0) + nombre }));
  }

  protected vendre(): void {
    const { quantite, motif } = this.vente();
    if (quantite === null) return;
    this.enregistrer({ type: 'SORTIE', quantite, lotId: null, motif: motif || null }, 'Vente enregistrée.');
  }

  /** Choisit le lot à corriger, avec sa quantité actuelle comme point de départ. */
  protected compter(lotId: string): void {
    const lot = this.lots().find((l) => l.id === lotId);
    this.comptage.set({ lotId, reel: lot?.quantite ?? null, motif: '' });
  }

  protected corriger(): void {
    const { lotId, motif } = this.comptage();
    this.enregistrer({ type: 'AJUSTEMENT', quantite: this.ecart(), lotId, motif: motif || null }, 'Quantité corrigée.');
  }

  private enregistrer(requete: MouvementRequete, texte: string): void {
    this.envoi.set(true);
    this.stockService.enregistrerMouvement(this.id(), requete).subscribe({
      next: () => {
        this.vente.set(VENTE_VIDE);
        this.comptage.set(COMPTAGE_VIDE);
        this.reussir(texte);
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
    this.resume.actualiser();
    this.charger();
  }
}
