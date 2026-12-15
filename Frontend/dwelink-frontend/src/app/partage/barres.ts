import { Component, computed, input } from '@angular/core';

export interface LigneBarre {
  libelle: string;
  valeur: number;
}

/** Barres horizontales en CSS : la plus grande valeur occupe toute la largeur. */
@Component({
  selector: 'app-barres',
  template: `
    @if (lignes().length === 0) {
      <p class="discret">Aucune donnée.</p>
    } @else {
      <ul class="barres">
        @for (l of lignes(); track l.libelle) {
          <li>
            <span>{{ l.libelle }}</span>
            <span class="barre" aria-hidden="true"><span [style.width.%]="(100 * l.valeur) / maximum()"></span></span>
            <span class="nombre">{{ l.valeur }}</span>
          </li>
        }
      </ul>
    }
  `,
})
export class Barres {
  readonly lignes = input.required<LigneBarre[]>();
  /** Au moins 1 : évite une division par zéro quand toutes les valeurs sont nulles. */
  protected readonly maximum = computed(() => Math.max(1, ...this.lignes().map((l) => l.valeur)));
}
