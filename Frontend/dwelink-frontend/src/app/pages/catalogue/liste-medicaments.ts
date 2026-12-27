import { Component, OnInit, computed, inject, input, linkedSignal, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { FORMES, FormePharmaceutique, Medicament } from '../../modeles/catalogue.modele';
import { Etat, EtatListe } from '../../partage/etat-liste';
import { LibellePipe } from '../../partage/libelle.pipe';
import { simplifier } from '../../partage/simplifier';
import { plusRecentsDabord } from '../../partage/tri';
import { ICONES_FORMES, VisuelMedicament } from '../../partage/visuel-medicament';
import { AuthentificationService } from '../../securite/authentification.service';
import { CatalogueService } from '../../services/catalogue.service';

const PAR_PAGE = 12;

interface Filtres {
  q: string;
  categorie: string;
  laboratoire: string;
  forme: FormePharmaceutique | '';
  sansOrdonnance: boolean;
}

const SANS_FILTRE: Filtres = { q: '', categorie: '', laboratoire: '', forme: '', sansOrdonnance: false };

/** Valeurs différentes, sans les vides, par ordre alphabétique. */
function valeurs(liste: (string | null)[]): string[] {
  return [...new Set(liste.filter((v): v is string => !!v))].sort((a, b) => a.localeCompare(b, 'fr'));
}

/** Tout le catalogue est chargé une fois, puis filtré pendant la saisie. */
@Component({
  selector: 'app-liste-medicaments',
  imports: [FormsModule, RouterLink, EtatListe, LibellePipe, VisuelMedicament],
  templateUrl: './liste-medicaments.html',
})
export class ListeMedicaments implements OnInit {
  private readonly catalogueService = inject(CatalogueService);
  protected readonly authentification = inject(AuthentificationService);

  /** Nom recherché depuis la page d'accueil (paramètre d'URL « q »). */
  readonly q = input<string>();

  protected readonly icones = ICONES_FORMES;
  protected readonly sansFiltre = SANS_FILTRE;
  protected readonly etat = signal<Etat>('chargement');
  protected readonly medicaments = signal<Medicament[]>([]);
  protected readonly filtres = signal<Filtres>(SANS_FILTRE);

  protected readonly categories = computed(() => valeurs(this.medicaments().map((m) => m.categorie)));
  protected readonly laboratoires = computed(() => valeurs(this.medicaments().map((m) => m.laboratoire)));
  protected readonly formes = computed(() => FORMES.filter((f) => this.medicaments().some((m) => m.forme === f)));

  protected readonly trouves = computed(() => {
    const { q, categorie, laboratoire, forme, sansOrdonnance } = this.filtres();
    const recherche = simplifier(q);
    return this.medicaments().filter(
      (m) =>
        (!categorie || m.categorie === categorie) &&
        (!laboratoire || m.laboratoire === laboratoire) &&
        (!forme || m.forme === forme) &&
        (!sansOrdonnance || !m.ordonnanceRequise) &&
        simplifier([m.nomCommercial, m.codeBarres, ...m.compositions.map((c) => c.nomDci)].join(' ')).includes(recherche),
    );
  });

  /** Revient à la première page dès qu'un filtre change. */
  protected readonly page = linkedSignal({ source: this.filtres, computation: () => 1 });
  protected readonly totalPages = computed(() => Math.ceil(this.trouves().length / PAR_PAGE));
  protected readonly affiches = computed(() => this.trouves().slice((this.page() - 1) * PAR_PAGE, this.page() * PAR_PAGE));

  /** Numéros de page à afficher ; null représente « … ». */
  protected readonly pages = computed(() => {
    const total = this.totalPages();
    if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
    const courante = this.page();
    const pages: (number | null)[] = [1];
    if (courante > 3) pages.push(null);
    for (let p = Math.max(2, courante - 1); p <= Math.min(total - 1, courante + 1); p++) pages.push(p);
    if (courante < total - 2) pages.push(null);
    pages.push(total);
    return pages;
  });

  ngOnInit(): void {
    const q = this.q();
    if (q) this.filtrer({ q });
    this.charger();
  }

  protected charger(): void {
    this.etat.set('chargement');
    this.catalogueService.rechercher().subscribe({
      next: (medicaments) => {
        // Le catalogue public reste trié par nom ; l'administrateur voit d'abord ses derniers ajouts
        this.medicaments.set(this.authentification.estAdmin() ? plusRecentsDabord(medicaments) : medicaments);
        this.etat.set('pret');
      },
      error: () => this.etat.set('erreur'),
    });
  }

  protected filtrer(valeurs: Partial<Filtres>): void {
    this.filtres.update((f) => ({ ...f, ...valeurs }));
  }

  protected allerPage(page: number): void {
    this.page.set(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}
