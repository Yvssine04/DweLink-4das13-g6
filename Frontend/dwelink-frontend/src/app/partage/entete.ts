import { Component, DestroyRef, ElementRef, effect, inject, signal, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { filter } from 'rxjs';
import { AuthentificationService } from '../securite/authentification.service';
import { NotificationService } from '../services/notification.service';
import { PharmacieService } from '../services/pharmacie.service';
import { ProfilService } from '../services/profil.service';
import { PanneauNotifications } from './panneau-notifications';
import { Personnage } from './personnage';
import { ThemeService } from './theme.service';

const INTERVALLE_BADGE_MS = 30_000;

@Component({
  selector: 'app-entete',
  imports: [RouterLink, RouterLinkActive, PanneauNotifications, Personnage],
  templateUrl: './entete.html',
  host: { '(document:click)': 'fermerMenusExterieurs($event)', '(keydown.escape)': 'fermerMenus()' },
})
export class Entete {
  protected readonly authentification = inject(AuthentificationService);
  protected readonly notifications = inject(NotificationService);
  protected readonly pharmacies = inject(PharmacieService);
  protected readonly profil = inject(ProfilService);
  protected readonly theme = inject(ThemeService);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
  protected readonly menuOuvert = signal(false);
  /** Chemin de la page ouverte, sans les paramètres. */
  protected readonly page = signal('');

  constructor() {
    effect(() => {
      if (this.authentification.utilisateurId() !== null) {
        untracked(() => {
          this.notifications.actualiserNonLues();
          if (this.authentification.estAdmin()) this.pharmacies.actualiserEnAttente();
          // En cas d'échec, l'en-tête garde le nom du token
          this.profil.charger(true).subscribe({ error: () => undefined });
        });
      }
    });
    const minuterie = setInterval(() => {
      if (this.authentification.utilisateurId() !== null && !document.hidden) {
        this.notifications.actualiserNonLues();
      }
    }, INTERVALLE_BADGE_MS);
    inject(DestroyRef).onDestroy(() => clearInterval(minuterie));

    inject(Router)
      .events.pipe(filter((e) => e instanceof NavigationEnd), takeUntilDestroyed())
      .subscribe((e) => {
        this.page.set(e.urlAfterRedirects.split(/[?#]/)[0]);
        this.menuOuvert.set(false);
        this.fermerMenus();
      });
  }

  protected fermerMenus(): void {
    this.element.nativeElement.querySelectorAll('details[open]').forEach((d) => d.removeAttribute('open'));
  }

  protected fermerMenusExterieurs(evenement: Event): void {
    if (!(evenement.target as Element).closest('app-entete details')) this.fermerMenus();
  }
}
