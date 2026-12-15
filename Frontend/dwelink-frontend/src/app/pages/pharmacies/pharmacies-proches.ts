import { DecimalPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { PharmacieProche } from '../../modeles/pharmacie.modele';
import { ChoixPosition, POSITION_VIDE, Position, positionComplete } from '../../partage/choix-position';
import { Etat, EtatListe } from '../../partage/etat-liste';
import { PharmacieService } from '../../services/pharmacie.service';

@Component({
  selector: 'app-pharmacies-proches',
  imports: [DecimalPipe, FormsModule, RouterLink, ChoixPosition, EtatListe],
  template: `
    <h1>Pharmacies près de moi</h1>

    <form class="carte ligne-formulaire" (ngSubmit)="rechercher()">
      <app-choix-position [(position)]="position" />
      <button class="bouton" [disabled]="!complete(position())">Rechercher</button>
    </form>

    @if (etat(); as e) {
      <app-etat-liste [etat]="e" [vide]="pharmacies().length === 0" (reessayer)="rechercher()"
                      messageVide="Aucune pharmacie dans ce rayon. Essayez un rayon plus grand." />
    }
    <div class="grille">
      @for (p of pharmacies(); track p.id) {
        <article class="carte">
          <h2><a [routerLink]="['/pharmacies', p.id]">{{ p.nom }}</a></h2>
          <p><strong>{{ p.distanceKm | number: '1.1-2' }} km</strong></p>
          <p>{{ p.adresse }}<br>{{ p.ville }}</p>
          @if (p.telephone) { <p><a [href]="'tel:' + p.telephone">{{ p.telephone }}</a></p> }
        </article>
      }
    </div>
  `,
})
export class PharmaciesProches {
  private readonly pharmacieService = inject(PharmacieService);

  protected readonly complete = positionComplete;
  protected readonly position = signal<Position>(POSITION_VIDE);
  protected readonly etat = signal<Etat | null>(null);
  protected readonly pharmacies = signal<PharmacieProche[]>([]);

  protected rechercher(): void {
    const p = this.position();
    if (!positionComplete(p)) return;
    this.etat.set('chargement');
    this.pharmacies.set([]);
    this.pharmacieService.rechercherProches(p.lat, p.lng, p.rayonKm).subscribe({
      next: (pharmacies) => {
        this.pharmacies.set(pharmacies);
        this.etat.set('pret');
      },
      error: () => this.etat.set('erreur'),
    });
  }
}
