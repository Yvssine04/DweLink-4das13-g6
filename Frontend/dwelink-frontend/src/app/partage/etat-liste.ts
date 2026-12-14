import { Component, input, output } from '@angular/core';

export type Etat = 'chargement' | 'erreur' | 'pret';

/** Remplace le contenu d'une page pendant le chargement, après un échec ou quand il n'y a rien à afficher. */
@Component({
  selector: 'app-etat-liste',
  template: `
    @if (etat() === 'chargement') {
      <p class="etat" role="status"><span class="rotation" aria-hidden="true"></span>Chargement…</p>
    } @else if (etat() === 'erreur') {
      <div class="etat">
        <p>Les données n'ont pas pu être chargées.</p>
        <button type="button" class="bouton bouton-secondaire" (click)="reessayer.emit()">Réessayer</button>
      </div>
    } @else if (vide()) {
      <p class="etat">{{ messageVide() }}</p>
    }
  `,
})
export class EtatListe {
  readonly etat = input.required<Etat>();
  readonly vide = input(false);
  readonly messageVide = input('Aucun résultat.');
  readonly reessayer = output<void>();
}
