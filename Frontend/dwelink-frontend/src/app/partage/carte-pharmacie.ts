import { DecimalPipe } from '@angular/common';
import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Pharmacie } from '../modeles/pharmacie.modele';
import { AuthentificationService } from '../securite/authentification.service';

/** Carte d'une pharmacie validée, utilisée par la liste et par la recherche de proximité. */
@Component({
  selector: 'app-carte-pharmacie',
  imports: [DecimalPipe, RouterLink],
  template: `
    @let p = pharmacie();
    <article [class]="'officine teinte-' + teinte() % 3" [style.--i]="teinte() % 9">
      <span class="officine-store" aria-hidden="true"></span>
      <div class="officine-tete">
        <span class="officine-logo" aria-hidden="true"><i class="bi bi-shop-window"></i></span>
        <div>
          <h2><a [routerLink]="['/pharmacies', p.id]">{{ p.nom }}</a> <i class="bi bi-patch-check-fill" role="img" aria-label="Pharmacie vérifiée"></i></h2>
          <span class="officine-ville"><i class="bi bi-geo-alt-fill" aria-hidden="true"></i>{{ p.ville }}</span>
        </div>
        @if (distanceKm() !== null) { <strong class="officine-distance">{{ distanceKm() | number: '1.1-1' }} km</strong> }
      </div>
      <ul>
        @if (p.adresse) { <li><i class="bi bi-signpost-2" aria-hidden="true"></i>{{ p.adresse }}</li> }
        @if (p.telephone) { <li><i class="bi bi-telephone" aria-hidden="true"></i><a [href]="'tel:' + p.telephone">{{ p.telephone }}</a></li> }
      </ul>
      <div class="officine-actions">
        @if (peutReserver()) {
          <a class="officine-principal" routerLink="/reservations/nouvelle" [queryParams]="{ pharmacieId: p.id }"><i class="bi bi-bag-plus" aria-hidden="true"></i>Réserver</a>
        }
        <a [routerLink]="['/pharmacies', p.id]"><i class="bi bi-eye" aria-hidden="true"></i>Voir la fiche</a>
        @if (itineraire(); as lien) {
          <a [href]="lien" target="_blank" rel="noopener"><i class="bi bi-sign-turn-right" aria-hidden="true"></i>Itinéraire</a>
        }
      </div>
    </article>
  `,
})
export class CartePharmacie {
  private readonly authentification = inject(AuthentificationService);

  readonly pharmacie = input.required<Pharmacie>();
  readonly distanceKm = input<number | null>(null);
  /** Position dans la liste : alterne les trois couleurs du thème. */
  readonly teinte = input(0);

  /** Un pharmacien reçoit les réservations, il n'en fait pas. */
  protected readonly peutReserver = computed(() => !this.authentification.estPharmacien());
  protected readonly itineraire = computed(() => {
    const { latitude, longitude } = this.pharmacie();
    if (latitude === null || longitude === null) return null;
    return `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`;
  });
}
