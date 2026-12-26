import { Component, inject, model, output, signal } from '@angular/core';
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

/** Choix d'une position et d'un rayon : géolocalisation du navigateur, ou coordonnées à la main. */
@Component({
  selector: 'app-choix-position',
  imports: [FormsModule],
  template: `
    <button type="button" class="bouton-position" [class.trouvee]="complete(position())" [disabled]="recherche()" (click)="localiser()">
      <span class="radar"><i [class]="'bi ' + (complete(position()) ? 'bi-check-lg' : 'bi-crosshair')" aria-hidden="true"></i></span>
      <span>
        <strong>{{ recherche() ? 'Localisation…' : complete(position()) ? 'Position trouvée' : 'Utiliser ma position' }}</strong>
        <small>{{ complete(position()) ? 'Cliquez pour la mettre à jour' : 'Votre navigateur demande la permission' }}</small>
      </span>
    </button>

    <label class="proximite-rayon">
      <span>Distance <strong>{{ position().rayonKm }} km</strong></span>
      <input type="range" min="1" max="50" step="1" [style.--p]="((position().rayonKm ?? 1) - 1) / 49 * 100 + '%'" [ngModel]="position().rayonKm"
             [ngModelOptions]="{ standalone: true }" (ngModelChange)="changer({ rayonKm: $event })" (change)="valide.emit()">
    </label>

    <details class="proximite-manuel">
      <summary>Saisir les coordonnées à la main</summary>
      <div class="feuille-champs">
        <label>Latitude
          <input type="number" step="any" min="-90" max="90" placeholder="36.8065" [ngModel]="position().lat"
                 [ngModelOptions]="{ standalone: true }" (ngModelChange)="changer({ lat: $event })" (change)="valide.emit()">
        </label>
        <label>Longitude
          <input type="number" step="any" min="-180" max="180" placeholder="10.1815" [ngModel]="position().lng"
                 [ngModelOptions]="{ standalone: true }" (ngModelChange)="changer({ lng: $event })" (change)="valide.emit()">
        </label>
      </div>
    </details>
  `,
  host: { class: 'choix-position' },
})
export class ChoixPosition {
  private readonly messages = inject(MessageService);
  readonly position = model.required<Position>();
  /** Émis quand l'utilisateur a fini de choisir : position trouvée, curseur relâché ou coordonnée saisie. */
  readonly valide = output<void>();
  protected readonly recherche = signal(false);
  protected readonly complete = positionComplete;

  protected changer(valeurs: Partial<Position>): void {
    this.position.update((p) => ({ ...p, ...valeurs }));
  }

  protected localiser(): void {
    this.recherche.set(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        this.recherche.set(false);
        this.changer({ lat: coords.latitude, lng: coords.longitude });
        this.valide.emit();
      },
      () => {
        this.recherche.set(false);
        this.messages.erreur('Position indisponible. Autorisez la géolocalisation ou saisissez les coordonnées.');
      },
    );
  }
}
