import { Component, computed, input, signal } from '@angular/core';

export interface PartAnneau {
  cle: string;
  libelle: string;
  valeur: number;
}

/** Longueur du cercle de rayon 42, sur laquelle sont posées les parts. */
const TOUR = 2 * Math.PI * 42;
const ESPACE = 3;

/** Anneau de répartition. Le survol d'une part ou de sa légende affiche son pourcentage au centre. */
@Component({
  selector: 'app-anneau',
  template: `
    <div class="anneau">
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <circle class="anneau-fond" cx="50" cy="50" r="42" />
        @for (p of arcs(); track p.cle) {
          <circle [class]="'anneau-part part-' + p.cle" [class.survol]="survol() === p.cle" [class.efface]="survol() && survol() !== p.cle" cx="50" cy="50" r="42"
                  [attr.stroke-dasharray]="p.longueur + ' ' + tour" [attr.stroke-dashoffset]="-p.debut"
                  (pointerenter)="survol.set(p.cle)" (pointerleave)="survol.set(null)" />
        }
      </svg>
      <p class="anneau-centre">
        @if (choisie(); as p) { <strong>{{ p.pourcentage }} %</strong><span>{{ p.libelle }}</span> }
        @else { <strong>{{ total() }}</strong><span>{{ unite() }}</span> }
      </p>
    </div>
    <ul class="anneau-legende">
      @for (p of arcs(); track p.cle) {
        <li tabindex="0" [class.survol]="survol() === p.cle" (pointerenter)="survol.set(p.cle)" (pointerleave)="survol.set(null)" (focus)="survol.set(p.cle)" (blur)="survol.set(null)">
          <span [class]="'anneau-point part-' + p.cle" aria-hidden="true"></span>{{ p.libelle }}<strong>{{ p.valeur }}</strong>
        </li>
      }
    </ul>
  `,
})
export class Anneau {
  readonly parts = input.required<PartAnneau[]>();
  readonly unite = input('au total');

  protected readonly tour = TOUR;
  protected readonly survol = signal<string | null>(null);
  protected readonly total = computed(() => this.parts().reduce((somme, p) => somme + p.valeur, 0));
  protected readonly arcs = computed(() => {
    const total = Math.max(1, this.total());
    const espace = this.parts().filter((p) => p.valeur > 0).length > 1 ? ESPACE : 0;
    let debut = 0;
    return this.parts().map((p) => {
      const part = (p.valeur / total) * TOUR;
      const arc = { ...p, debut, longueur: Math.max(0, part - espace), pourcentage: Math.round((100 * p.valeur) / total) };
      debut += part;
      return arc;
    });
  });
  protected readonly choisie = computed(() => this.arcs().find((p) => p.cle === this.survol()));
}
