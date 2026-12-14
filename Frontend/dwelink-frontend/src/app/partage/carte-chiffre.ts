import { DecimalPipe } from '@angular/common';
import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Etat } from './etat-liste';

/** Carte du tableau de bord : un chiffre, ou « Service indisponible » si le microservice ne répond pas. */
@Component({
  selector: 'app-carte-chiffre',
  imports: [DecimalPipe, RouterLink],
  template: `
    <h3>{{ titre() }}</h3>
    @switch (etat()) {
      @case ('chargement') { <p class="discret" role="status">Chargement…</p> }
      @case ('erreur') { <p class="indisponible">Service indisponible</p> }
      @default { <p class="chiffre">{{ valeur() | number }}</p> }
    }
    @if (lien(); as chemin) {
      <a [routerLink]="chemin">{{ texteLien() }}</a>
    }
  `,
  host: { class: 'carte carte-chiffre' },
})
export class CarteChiffre {
  readonly titre = input.required<string>();
  readonly etat = input.required<Etat>();
  readonly valeur = input<number | null | undefined>(null);
  readonly lien = input<string>();
  readonly texteLien = input('Voir');
}
