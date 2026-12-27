import { DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { PharmacieProche } from '../../modeles/pharmacie.modele';
import { CartePharmacie } from '../../partage/carte-pharmacie';
import { POSITION_VIDE, Position, positionComplete } from '../../partage/choix-position';
import { Etat, EtatListe } from '../../partage/etat-liste';
import { MessageService } from '../../partage/message.service';
import { PharmacieService } from '../../services/pharmacie.service';

@Component({
  selector: 'app-pharmacies-proches',
  imports: [DecimalPipe, FormsModule, RouterLink, CartePharmacie, EtatListe],
  template: `
    <section class="bandeau-page">
      <div class="bandeau-page-texte">
        <span class="surtitre-clair"><i class="bi bi-geo-alt-fill" aria-hidden="true"></i>Autour de vous</span>
        <h1>Pharmacies près de moi</h1>
        <p>Partagez votre position et choisissez une distance. Les pharmacies les plus proches s'affichent en premier.</p>
        <div class="bandeau-page-chips">
          <a routerLink="/pharmacies" class="chip-action"><i class="bi bi-shop" aria-hidden="true"></i>Toutes les pharmacies</a>
        </div>
      </div>
      <img src="illustrations/reservation.svg" alt="" width="420" height="260">
    </section>

    <div class="feuille-scene">
      <section class="panneau proximite" aria-label="Recherche">
        <form #f="ngForm" class="proximite-form" (ngSubmit)="rechercher()">
          <button type="button" class="bouton-position" [class.trouvee]="complete(position())" [disabled]="localisation()" (click)="localiser()">
            <span class="radar"><i [class]="'bi ' + (complete(position()) ? 'bi-check-lg' : 'bi-crosshair')" aria-hidden="true"></i></span>
            <span>
              <strong>{{ localisation() ? 'Localisation…' : complete(position()) ? 'Position trouvée' : 'Utiliser ma position' }}</strong>
              <small>{{ complete(position()) ? 'Cliquez pour la mettre à jour' : 'La recherche se lance toute seule' }}</small>
            </span>
          </button>

          <label class="proximite-rayon">
            <span>Distance <strong>{{ position().rayonKm }} km</strong></span>
            <input type="range" name="rayon" min="1" max="50" step="1" [style.--p]="((position().rayonKm ?? 1) - 1) / 49 * 100 + '%'"
                   [ngModel]="position().rayonKm" (ngModelChange)="changer({ rayonKm: $event })" (change)="rechercher()">
          </label>

          <details class="proximite-manuel">
            <summary>Saisir les coordonnées à la main</summary>
            <div class="feuille-champs">
              <label>Latitude
                <input type="number" step="any" min="-90" max="90" name="lat" placeholder="36.8065" [ngModel]="position().lat" (ngModelChange)="changer({ lat: $event })">
              </label>
              <label>Longitude
                <input type="number" step="any" min="-180" max="180" name="lng" placeholder="10.1815" [ngModel]="position().lng" (ngModelChange)="changer({ lng: $event })">
              </label>
            </div>
            @if (f.controls['lat']?.invalid || f.controls['lng']?.invalid) {
              <p class="alerte" role="alert">La latitude va de -90 à 90 et la longitude de -180 à 180.</p>
            }
            <button class="bouton" [disabled]="f.invalid || !complete(position())">Rechercher</button>
          </details>
        </form>

        <div class="carte-radar" [class.actif]="etat() === 'chargement' || localisation()" aria-hidden="true">
          <span class="carte-radar-moi"><i class="bi bi-person-fill"></i></span>
          @for (r of reperes(); track r.id) {
            <span class="carte-radar-point" [class.survol]="survol() === r.id" [style.left.%]="r.x" [style.top.%]="r.y"
                  (mouseenter)="survol.set(r.id)" (mouseleave)="survol.set(null)"><i class="bi bi-plus-lg"></i><small>{{ r.nom }}</small></span>
          }
          <span class="carte-radar-echelle">{{ position().rayonKm }} km</span>
        </div>
      </section>
    </div>

    @if (etat(); as e) {
      @if (e === 'pret' && pharmacies().length > 0) {
        <h2 class="proximite-titre">{{ pharmacies().length }} pharmacie{{ pharmacies().length > 1 ? 's' : '' }} autour de vous
          <small>la plus proche est à {{ pharmacies()[0].distanceKm | number: '1.1-1' }} km</small></h2>
      }
      <app-etat-liste [etat]="e" [vide]="pharmacies().length === 0" (reessayer)="rechercher()"
                      messageVide="Aucune pharmacie à cette distance. Essayez une distance plus grande." />
    }
    <div class="officines">
      @for (p of pharmacies(); track p.id) {
        <app-carte-pharmacie [class.survol]="survol() === p.id" [pharmacie]="p" [distanceKm]="p.distanceKm" [teinte]="$index"
                             (mouseenter)="survol.set(p.id)" (mouseleave)="survol.set(null)" />
      }
    </div>
  `,
})
export class PharmaciesProches {
  private readonly pharmacieService = inject(PharmacieService);
  private readonly messages = inject(MessageService);
  private derniereRecherche = 0;

  protected readonly complete = positionComplete;
  protected readonly position = signal<Position>(POSITION_VIDE);
  /** Position et rayon de la dernière recherche : le radar reste juste pendant que l'on déplace le curseur. */
  private readonly centre = signal<{ lat: number; lng: number; rayonKm: number } | null>(null);
  protected readonly localisation = signal(false);
  protected readonly etat = signal<Etat | null>(null);
  protected readonly pharmacies = signal<PharmacieProche[]>([]);
  /** Pharmacie survolée, mise en avant à la fois sur le radar et dans la liste. */
  protected readonly survol = signal<number | null>(null);

  /** Place chaque pharmacie sur le radar selon sa direction et sa distance, en pourcentage. */
  protected readonly reperes = computed(() => {
    const c = this.centre();
    if (!c) return [];
    return this.pharmacies().flatMap(({ id, nom, latitude, longitude, distanceKm }) => {
      if (latitude === null || longitude === null) return [];
      const angle = Math.atan2(latitude - c.lat, (longitude - c.lng) * Math.cos((c.lat * Math.PI) / 180));
      // Au moins 13 % : une pharmacie très proche ne doit pas cacher le point central
      const rayon = Math.max(Math.min(distanceKm / c.rayonKm, 1) * 43, 13);
      return [{ id, nom, x: 50 + rayon * Math.cos(angle), y: 50 - rayon * Math.sin(angle) }];
    });
  });

  protected changer(valeurs: Partial<Position>): void {
    this.position.update((p) => ({ ...p, ...valeurs }));
  }

  protected localiser(): void {
    this.localisation.set(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        this.localisation.set(false);
        this.changer({ lat: coords.latitude, lng: coords.longitude });
        this.rechercher();
      },
      () => {
        this.localisation.set(false);
        this.messages.erreur('Position indisponible. Autorisez la géolocalisation ou saisissez les coordonnées.');
      },
    );
  }

  protected rechercher(): void {
    const p = this.position();
    if (!positionComplete(p)) return;
    const numero = ++this.derniereRecherche;
    this.etat.set('chargement');
    this.pharmacies.set([]);
    this.pharmacieService.rechercherProches(p.lat, p.lng, p.rayonKm).subscribe({
      next: (pharmacies) => {
        // Seule la réponse à la dernière recherche compte
        if (numero !== this.derniereRecherche) return;
        this.centre.set(p);
        this.pharmacies.set([...pharmacies].sort((a, b) => a.distanceKm - b.distanceKm));
        this.etat.set('pret');
      },
      error: () => {
        if (numero === this.derniereRecherche) this.etat.set('erreur');
      },
    });
  }
}
