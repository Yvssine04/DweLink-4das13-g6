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

@Component({
  selector: 'app-liste-gardes',
  imports: [DatePipe],
  template: `
    <ul class="liste">
      @for (g of gardes(); track g.id) {
        <li><span>Du {{ g.debut | date: "d MMMM y 'à' HH:mm" }}</span><span>au {{ g.fin | date: "d MMMM y 'à' HH:mm" }}</span></li>
      }
    </ul>
  `,
})
export class ListeGardes {
  readonly gardes = input.required<Garde[]>();
}
