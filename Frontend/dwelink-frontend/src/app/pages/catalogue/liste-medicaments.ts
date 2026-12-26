import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Medicament } from '../../modeles/catalogue.modele';
import { Etat, EtatListe } from '../../partage/etat-liste';
import { LibellePipe } from '../../partage/libelle.pipe';
import { Statut } from '../../partage/statut';
import { AuthentificationService } from '../../securite/authentification.service';
import { CatalogueService } from '../../services/catalogue.service';
import { environment } from '../../../environments/environment';
 
const PAR_PAGE = 10;
 
@Component({
  selector: 'app-liste-medicaments',
  imports: [FormsModule, RouterLink, EtatListe, LibellePipe, Statut],
  templateUrl: './liste-medicaments.html',
})
export class ListeMedicaments implements OnInit {
  private readonly catalogueService = inject(CatalogueService);
  protected readonly authentification = inject(AuthentificationService);
 
  /** Nom recherché depuis la page d'accueil (paramètre d'URL « q »). */
  readonly q = input<string>();
 
  protected readonly imagesUrl = environment.imagesUrl;
  protected readonly filtres = { q: '', categorie: '', laboratoire: '' };
  protected readonly etat = signal<Etat>('chargement');
  protected readonly tousLesMedicaments = signal<Medicament[]>([]);
  protected readonly pageCourante = signal(1);
  protected readonly parPage = PAR_PAGE;
 
  /** Nombre total de pages */
  protected readonly totalPages = computed(() =>
    Math.ceil(this.tousLesMedicaments().length / PAR_PAGE)
  );
 
  /** Médicaments de la page courante */
  protected readonly medicaments = computed(() => {
    const debut = (this.pageCourante() - 1) * PAR_PAGE;
    return this.tousLesMedicaments().slice(debut, debut + PAR_PAGE);
  });
 
  /** Tableau des numéros de page à afficher */
  protected readonly pages = computed(() => {
    const total = this.totalPages();
    if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
    const courante = this.pageCourante();
    const pages: (number | null)[] = [1];
    if (courante > 3) pages.push(null);
    for (let p = Math.max(2, courante - 1); p <= Math.min(total - 1, courante + 1); p++) {
      pages.push(p);
    }
    if (courante < total - 2) pages.push(null);
    pages.push(total);
    return pages;
  });
 
  ngOnInit(): void {
    this.filtres.q = this.q() ?? '';
    this.rechercher();
  }
 
  protected rechercher(): void {
    const { q, categorie, laboratoire } = this.filtres;
    this.etat.set('chargement');
    this.tousLesMedicaments.set([]);
    this.pageCourante.set(1);
    this.catalogueService.rechercher(q, categorie, laboratoire).subscribe({
      next: (medicaments) => {
        this.tousLesMedicaments.set(medicaments);
        this.etat.set('pret');
      },
      error: () => this.etat.set('erreur'),
    });
  }
 
  protected allerPage(page: number | null): void {
    if (page === null) return;
    const total = this.totalPages();
    if (page < 1 || page > total) return;
    this.pageCourante.set(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}
 