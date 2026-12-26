import { Component, computed, input } from '@angular/core';

/** Barre du stock disponible, avec un repère au seuil d'alerte. */
@Component({
  selector: 'app-jauge-stock',
  template: `<span class="jauge-remplie" [style.width.%]="(quantite() / maximum()) * 100"></span><i [style.left.%]="(seuil() / maximum()) * 100"></i>`,
  host: { class: 'jauge-stock', role: 'img', '[class.basse]': 'quantite() <= seuil()', '[attr.aria-label]': "quantite() + ' boîtes, seuil ' + seuil()" },
})
export class JaugeStock {
  readonly quantite = input.required<number>();
  readonly seuil = input.required<number>();

  /** Le seuil est au plus à la moitié de la barre. */
  protected readonly maximum = computed(() => Math.max(this.quantite(), this.seuil() * 2, 1));
}
