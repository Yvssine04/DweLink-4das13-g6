import { Component, DestroyRef, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthentificationService } from '../../securite/authentification.service';
 
/** Exemples affichés tour à tour dans le champ de recherche. */
const EXEMPLES = ['Doliprane', 'Augmentin', 'Ventoline', 'Spasfon', 'Advil'];
 
@Component({
  selector: 'app-accueil',
  imports: [FormsModule, RouterLink],
  templateUrl: './accueil.html',
})
export class Accueil {
  private readonly router = inject(Router);
  protected readonly authentification = inject(AuthentificationService);
  protected recherche = '';
  protected readonly exemple = signal(EXEMPLES[0]);
 
  constructor() {
    let i = 0;
    const minuterie = setInterval(() => this.exemple.set(EXEMPLES[++i % EXEMPLES.length]), 2500);
    inject(DestroyRef).onDestroy(() => clearInterval(minuterie));
  }
 
  /** Ouvre le catalogue avec le nom saisi déjà dans le champ de recherche. */
  protected rechercher(): void {
    const q = this.recherche.trim();
    this.router.navigate(['/medicaments'], { queryParams: q ? { q } : {} });
  }
}
 