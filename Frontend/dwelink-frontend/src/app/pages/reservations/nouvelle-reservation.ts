import { DecimalPipe } from '@angular/common';
import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ArticleStock } from '../../modeles/stock.modele';
import { Etat, EtatListe } from '../../partage/etat-liste';
import { LibellePipe } from '../../partage/libelle.pipe';
import { MessageService } from '../../partage/message.service';
import { ReferentielService } from '../../partage/referentiel.service';
import { ReservationService } from '../../services/reservation.service';
import { StockService } from '../../services/stock.service';
import { environment } from '../../../environments/environment';
 
/** Les prix viennent du stock de la pharmacie, le nom et l'ordonnance viennent du catalogue. */
@Component({
  selector: 'app-nouvelle-reservation',
  imports: [DecimalPipe, FormsModule, RouterLink, EtatListe, LibellePipe],
  templateUrl: './nouvelle-reservation.html',
})
export class NouvelleReservation implements OnInit {
  private readonly stockService = inject(StockService);
  private readonly reservationService = inject(ReservationService);
  private readonly messages = inject(MessageService);
  private readonly router = inject(Router);
  protected readonly referentiel = inject(ReferentielService);
 
  /** Choix présélectionnés (paramètres d'URL). */
  readonly pharmacieId = input<string>();
  readonly medicamentId = input<string>();
 
  protected readonly pharmacie = signal<number | null>(null);
  protected readonly etat = signal<Etat | null>(null);
  private readonly articles = signal<ArticleStock[]>([]);
  /** Quantité demandée par identifiant de médicament. */
  protected readonly quantites = signal<Record<number, number>>({});
  protected readonly envoi = signal(false);
  protected readonly imagesUrl = environment.imagesUrl;
 
  /** Recherche dans les pharmacies (nom, ville, adresse) et dans les médicaments de la pharmacie choisie. */
  protected readonly recherchePharmacie = signal('');
  protected readonly rechercheMedicament = signal('');
 
  protected readonly pharmacieChoisie = computed(
    () => this.referentiel.pharmacies().find((p) => p.id === this.pharmacie()) ?? null,
  );
  /** Filtre par ville, proposé quand les pharmacies sont dans plusieurs villes. */
  protected readonly ville = signal('');
  protected readonly villes = computed(() =>
    [...new Set(this.referentiel.pharmacies().map((p) => p.ville).filter(Boolean))].sort((a, b) => a.localeCompare(b)),
  );
  protected readonly pharmaciesFiltrees = computed(() => {
    const texte = this.recherchePharmacie().trim().toLowerCase();
    return this.referentiel
      .pharmacies()
      .filter((p) => this.ville() === '' || p.ville === this.ville())
      .filter((p) => !texte || [p.nom, p.ville, p.adresse ?? ''].some((v) => v.toLowerCase().includes(texte)));
  });
  protected readonly lignesFiltrees = computed(() => {
    const texte = this.rechercheMedicament().trim().toLowerCase();
    return this.lignesDisponibles().filter(
      (l) =>
        !texte ||
        [l.medicament.nomCommercial, l.medicament.laboratoire ?? '', l.medicament.categorie ?? ''].some((v) =>
          v.toLowerCase().includes(texte),
        ),
    );
  });
  protected readonly nombreBoites = computed(() => this.lignesChoisies().reduce((somme, l) => somme + l.quantite, 0));
  /** Étape affichée dans la barre d'avancement : 1 pharmacie, 2 médicaments, 3 confirmation. */
  protected readonly etape = computed(() => (this.pharmacie() === null ? 1 : this.lignesChoisies().length === 0 ? 2 : 3));
 
  protected readonly lignesDisponibles = computed(() => {
    const catalogue = new Map(this.referentiel.medicamentsActifs().map((m) => [m.id, m]));
    return this.articles().flatMap((article) => {
      const medicament = catalogue.get(article.medicamentId);
      return medicament && article.quantiteDisponible > 0 ? [{ article, medicament }] : [];
    });
  });
 
  protected readonly lignesChoisies = computed(() =>
    this.lignesDisponibles()
      .map((ligne) => ({ ...ligne, quantite: this.quantites()[ligne.medicament.id] ?? 0 }))
      .filter((ligne) => ligne.quantite > 0),
  );
  protected readonly valide = computed(
    () =>
      this.lignesChoisies().length > 0 &&
      this.lignesChoisies().every((l) => Number.isInteger(l.quantite) && l.quantite <= l.article.quantiteDisponible),
  );
  protected readonly total = computed(() =>
    this.lignesChoisies().reduce((somme, l) => somme + l.quantite * l.article.prixVente, 0),
  );
 
  ngOnInit(): void {
    this.referentiel.chargerPharmacies();
    this.referentiel.chargerMedicaments();
    const medicament = Number(this.medicamentId());
    const pharmacie = Number(this.pharmacieId());
    if (pharmacie) this.choisirPharmacie(pharmacie, medicament ? { [medicament]: 1 } : {});
  }
 
  protected choisirPharmacie(id: number | null, quantites: Record<number, number> = {}): void {
    this.pharmacie.set(id);
    this.articles.set([]);
    this.quantites.set(quantites);
    if (id === null) return;
    this.etat.set('chargement');
    this.stockService.lister(id).subscribe({
      next: (articles) => {
        if (this.pharmacie() !== id) return; // une autre pharmacie a été choisie entre-temps
        this.articles.set(articles);
        this.etat.set('pret');
      },
      error: () => this.etat.set('erreur'),
    });
  }
 
  protected changerQuantite(medicamentId: number, quantite: number | null): void {
    this.quantites.update((q) => ({ ...q, [medicamentId]: quantite ?? 0 }));
  }
 
  /** Boutons − et + : la quantité reste entre 0 et le stock disponible. */
  protected ajuster(medicamentId: number, ecart: number, maximum: number): void {
    const actuelle = this.quantites()[medicamentId] ?? 0;
    this.changerQuantite(medicamentId, Math.min(maximum, Math.max(0, Math.trunc(actuelle) + ecart)));
  }
 
  protected changerDePharmacie(): void {
    this.choisirPharmacie(null);
    this.etat.set(null);
    this.rechercheMedicament.set('');
  }
 
  protected reserver(): void {
    const pharmacieId = this.pharmacie();
    if (pharmacieId === null || !this.valide()) return;
    this.envoi.set(true);
    const lignes = this.lignesChoisies().map(({ article, medicament, quantite }) => ({
      medicamentId: medicament.id,
      nomMedicament: medicament.nomCommercial,
      quantite,
      prixUnitaire: article.prixVente,
      ordonnanceRequise: medicament.ordonnanceRequise ?? false,
    }));
    this.reservationService.creer({ pharmacieId, lignes }).subscribe({
      next: (reservation) => {
        this.messages.succes('Réservation envoyée à la pharmacie.');
        void this.router.navigate(['/reservations', reservation.id]);
      },
      error: () => this.envoi.set(false),
    });
  }
}
 