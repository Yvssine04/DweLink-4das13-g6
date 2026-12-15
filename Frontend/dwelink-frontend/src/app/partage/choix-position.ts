import { Component, inject, model, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MessageService } from './message.service';

export interface Position {
  lat: number | null;
  lng: number | null;
  rayonKm: number | null;
}

/** Position de départ : coordonnées à saisir, rayon de 5 km comme dans le backend. */
export const POSITION_VIDE: Position = { lat: null, lng: null, rayonKm: 5 };

export function positionComplete(p: Position): p is { lat: number; lng: number; rayonKm: number } {
  return p.lat !== null && p.lng !== null && p.rayonKm !== null;
}

/** Saisie d'une position et d'un rayon, à la main ou par la géolocalisation du navigateur. */
@Component({
  selector: 'app-choix-position',
  imports: [FormsModule],
  template: `
    <label>Latitude
      <input type="number" step="any" min="-90" max="90" [ngModel]="position().lat"
             [ngModelOptions]="{ standalone: true }" (ngModelChange)="changer({ lat: $event })">
    </label>
    <label>Longitude
      <input type="number" step="any" min="-180" max="180" [ngModel]="position().lng"
             [ngModelOptions]="{ standalone: true }" (ngModelChange)="changer({ lng: $event })">
    </label>
    <label>Rayon (km)
      <input type="number" step="any" min="1" [ngModel]="position().rayonKm"
             [ngModelOptions]="{ standalone: true }" (ngModelChange)="changer({ rayonKm: $event })">
    </label>
    <button type="button" class="bouton bouton-secondaire" [disabled]="recherche()" (click)="localiser()">
      {{ recherche() ? 'Localisation…' : 'Utiliser ma position' }}
    </button>
  `,
  host: { class: 'ligne-formulaire' },
})
export class ChoixPosition {
  private readonly messages = inject(MessageService);
  readonly position = model.required<Position>();
  protected readonly recherche = signal(false);

  protected changer(valeurs: Partial<Position>): void {
    this.position.update((p) => ({ ...p, ...valeurs }));
  }

  protected localiser(): void {
    this.recherche.set(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        this.recherche.set(false);
        this.changer({ lat: coords.latitude, lng: coords.longitude });
      },
      () => {
        this.recherche.set(false);
        this.messages.erreur('Position indisponible. Autorisez la géolocalisation ou saisissez les coordonnées.');
      },
    );
  }
}
