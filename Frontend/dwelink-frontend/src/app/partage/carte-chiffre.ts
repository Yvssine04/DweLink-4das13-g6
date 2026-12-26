import { DecimalPipe } from '@angular/common';
import { Component, effect, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Etat } from './etat-liste';

const DUREE_MS = 900;

/** Carte du tableau de bord : un chiffre, ou « Service indisponible » si le microservice ne répond pas. */
@Component({
  selector: 'app-carte-chiffre',
  imports: [DecimalPipe, RouterLink],
  template: `
    <span class="chiffre-icone"><i [class]="'bi ' + icone()" aria-hidden="true"></i></span>
    <div>
      @switch (etat()) {
        @case ('chargement') { <p class="chiffre-attente" role="status"><span class="masque">Chargement…</span></p> }
        @case ('erreur') { <p class="indisponible">Service indisponible</p> }
        @default { <p class="chiffre">{{ affiche() | number: '1.0-0' }}</p> }
      }
      <h3>
        @if (lien(); as l) { <a [routerLink]="l">{{ titre() }}</a> } @else { {{ titre() }} }
      </h3>
    </div>
    @if (lien()) { <i class="bi bi-arrow-up-right chiffre-fleche" aria-hidden="true"></i> }
  `,
  host: { class: 'carte-chiffre', '[class]': "'teinte-' + teinte()", '[class.cliquable]': '!!lien()' },
})
export class CarteChiffre {
  readonly titre = input.required<string>();
  readonly etat = input.required<Etat>();
  readonly valeur = input<number | null | undefined>(null);
  readonly icone = input('bi-bar-chart');
  readonly teinte = input<'ciel' | 'menthe' | 'peche' | 'lavande'>('ciel');
  /** Page ouverte au clic, facultative. */
  readonly lien = input<string>();

  /** Le chiffre monte jusqu'à sa valeur. */
  protected readonly affiche = signal(0);

  constructor() {
    effect((nettoyer) => {
      const cible = this.valeur() ?? 0;
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
        this.affiche.set(cible);
        return;
      }
      const debut = performance.now();
      const avancer = (maintenant: number) => {
        const part = Math.min(1, Math.max(0, (maintenant - debut) / DUREE_MS));
        this.affiche.set(cible * (1 - (1 - part) ** 3));
        if (part < 1) image = requestAnimationFrame(avancer);
      };
      let image = requestAnimationFrame(avancer);
      nettoyer(() => cancelAnimationFrame(image));
    });
  }
}
