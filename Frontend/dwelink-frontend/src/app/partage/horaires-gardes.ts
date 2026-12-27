import { DatePipe, SlicePipe } from '@angular/common';
import { Component, input } from '@angular/core';
import { Garde, Horaire } from '../modeles/pharmacie.modele';
import { LibellePipe } from './libelle.pipe';

/** Horaires enregistrés d'une pharmacie, dans l'ordre envoyé par le backend (lundi à dimanche). */
@Component({
  selector: 'app-liste-horaires',
  imports: [LibellePipe, SlicePipe],
  template: `
    <ul class="liste">
      @for (h of horaires(); track h.id) {
        <li><span>{{ h.jour | libelle }}</span><span>{{ h.heureOuverture | slice: 0 : 5 }} - {{ h.heureFermeture | slice: 0 : 5 }}</span></li>
      }
    </ul>
  `,
})
export class ListeHoraires {
  readonly horaires = input.required<Horaire[]>();
}

/** Gardes d'une pharmacie : le début et la fin sont l'un sous l'autre, pour rester visibles ensemble sur tout écran. */
@Component({
  selector: 'app-liste-gardes',
  imports: [DatePipe],
  template: `
    <ul class="gardes-liste">
      @for (g of gardes(); track g.id) {
        <li class="garde">
          <span class="garde-date" aria-hidden="true"><strong>{{ g.debut | date: 'd' }}</strong>{{ g.debut | date: 'MMM' }}</span>
          <div>
            <strong>Du {{ g.debut | date: "d MMMM y 'à' HH:mm" }}</strong>
            <strong>au {{ g.fin | date: "d MMMM y 'à' HH:mm" }}</strong>
          </div>
        </li>
      }
    </ul>
  `,
})
export class ListeGardes {
  readonly gardes = input.required<Garde[]>();
}
