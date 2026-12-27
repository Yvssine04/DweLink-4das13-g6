import { Component, computed, input, linkedSignal } from '@angular/core';
import { environment } from '../../environments/environment';
import { FormePharmaceutique } from '../modeles/catalogue.modele';

export const ICONES_FORMES: Record<FormePharmaceutique, string> = {
  COMPRIME: 'bi-capsule-pill', GELULE: 'bi-capsule', SIROP: 'bi-cup-straw', INJECTION: 'bi-eyedropper', CREME: 'bi-bandaid',
  GOUTTES: 'bi-droplet', SPRAY: 'bi-wind', POUDRE: 'bi-hourglass-bottom', SUPPOSITOIRE: 'bi-suit-diamond', INHALATEUR: 'bi-lungs',
};

/** Couleur du thème pour chaque forme. */
const TEINTES: Record<FormePharmaceutique, string> = {
  COMPRIME: 'ciel', GELULE: 'menthe', SIROP: 'peche', INJECTION: 'lavande', CREME: 'rose',
  GOUTTES: 'ciel', SPRAY: 'menthe', POUDRE: 'peche', SUPPOSITOIRE: 'lavande', INHALATEUR: 'ciel',
};

/** À afficher tant que le médicament n'est pas chargé, ou s'il n'est plus au catalogue. */
export const SANS_VISUEL: { forme: FormePharmaceutique; imageUrl: string | null } = { forme: 'GELULE', imageUrl: null };

/** Photo du médicament ou, sans photo, l'icône de sa forme. */
@Component({
  selector: 'app-visuel-medicament',
  template: `
    @if (medicament().imageUrl && !imageAbsente()) {
      <img [src]="imagesUrl + '/' + medicament().imageUrl" alt="" loading="lazy" (error)="imageAbsente.set(true)">
    } @else {
      <i [class]="'bi ' + icone()" aria-hidden="true"></i>
    }
  `,
  host: { class: 'visuel', '[class]': "'fond-' + teinte()" },
})
export class VisuelMedicament {
  readonly medicament = input.required<{ forme: FormePharmaceutique; imageUrl: string | null }>();

  protected readonly imagesUrl = environment.imagesUrl;
  /** Vrai si le fichier n'existe plus sur le serveur. */
  protected readonly imageAbsente = linkedSignal({ source: () => this.medicament().imageUrl, computation: () => false });
  protected readonly icone = computed(() => ICONES_FORMES[this.medicament().forme] ?? 'bi-capsule');
  protected readonly teinte = computed(() => TEINTES[this.medicament().forme] ?? 'ciel');
}
