import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Medicament } from '../../modeles/catalogue.modele';
import { Etat, EtatListe } from '../../partage/etat-liste';
import { LibellePipe } from '../../partage/libelle.pipe';
import { Statut } from '../../partage/statut';
import { AuthentificationService } from '../../securite/authentification.service';
import { CatalogueService } from '../../services/catalogue.service';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-liste-medicaments',
  imports: [FormsModule, RouterLink, EtatListe, LibellePipe, Statut],
  templateUrl: './liste-medicaments.html',
})
export class ListeMedicaments implements OnInit {
  private readonly catalogueService = inject(CatalogueService);
  protected readonly authentification = inject(AuthentificationService);

  protected readonly imagesUrl = environment.imagesUrl;
  protected readonly filtres = { q: '', categorie: '', laboratoire: '' };
  protected readonly etat = signal<Etat>('chargement');
  protected readonly medicaments = signal<Medicament[]>([]);

  ngOnInit(): void {
    this.rechercher();
  }

  protected rechercher(): void {
    const { q, categorie, laboratoire } = this.filtres;
    this.etat.set('chargement');
    this.medicaments.set([]);
    this.catalogueService.rechercher(q, categorie, laboratoire).subscribe({
      next: (medicaments) => {
        this.medicaments.set(medicaments);
        this.etat.set('pret');
      },
      error: () => this.etat.set('erreur'),
    });
  }
}
