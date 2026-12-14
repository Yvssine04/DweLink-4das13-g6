import { Component, computed, input } from '@angular/core';
import { LibellePipe } from './libelle.pipe';

const POSITIFS = ['ACTIF', 'VALIDEE', 'CONFIRMEE', 'TERMINEE', 'ACCEPTE', 'RECU', 'ENVOYEE'];
const NEGATIFS = ['REFUSE', 'REFUSEE', 'SUSPENDU', 'SUSPENDUE', 'DESACTIVE', 'RETIRE', 'BLOQUE', 'PERIME', 'ECHOUEE'];
const NEUTRES = ['ANNULE', 'ANNULEE', 'EXPIREE'];

@Component({
  selector: 'app-statut',
  imports: [LibellePipe],
  template: `<span class="statut" [class]="classe()">{{ valeur() | libelle }}</span>`,
})
export class Statut {
  readonly valeur = input.required<string>();

  protected readonly classe = computed(() => {
    const valeur = this.valeur();
    if (POSITIFS.includes(valeur)) return 'statut-positif';
    if (NEGATIFS.includes(valeur)) return 'statut-negatif';
    if (NEUTRES.includes(valeur)) return 'statut-neutre';
    return 'statut-attente';
  });
}
