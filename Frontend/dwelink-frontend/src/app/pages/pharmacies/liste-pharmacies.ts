import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Pharmacie } from '../../modeles/pharmacie.modele';
import { Etat, EtatListe } from '../../partage/etat-liste';
import { PharmacieService } from '../../services/pharmacie.service';

@Component({
  selector: 'app-liste-pharmacies',
  imports: [FormsModule, RouterLink, EtatListe],
  templateUrl: './liste-pharmacies.html',
})
export class ListePharmacies implements OnInit {
  private readonly pharmacieService = inject(PharmacieService);

  protected ville = '';
  protected deGarde = false;
  protected readonly etat = signal<Etat>('chargement');
  protected readonly pharmacies = signal<Pharmacie[]>([]);

  ngOnInit(): void {
    this.rechercher();
  }

  protected rechercher(): void {
    this.etat.set('chargement');
    this.pharmacies.set([]);
    this.pharmacieService.rechercher(this.ville, this.deGarde).subscribe({
      next: (pharmacies) => {
        this.pharmacies.set(pharmacies);
        this.etat.set('pret');
      },
      error: () => this.etat.set('erreur'),
    });
  }
}
