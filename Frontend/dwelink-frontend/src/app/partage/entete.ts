import { Component, DestroyRef, ElementRef, computed, effect, inject, signal, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { filter } from 'rxjs';
import { AuthentificationService } from '../securite/authentification.service';
import { NotificationService } from '../services/notification.service';
import { PanneauNotifications } from './panneau-notifications';
import { ThemeService } from './theme.service';
 
const INTERVALLE_BADGE_MS = 30_000;
 
@Component({
  selector: 'app-entete',
  imports: [RouterLink, RouterLinkActive, PanneauNotifications],
  templateUrl: './entete.html',
  host: { '(document:click)': 'fermerMenusExterieurs($event)', '(keydown.escape)': 'fermerMenus()' },
})
export class Entete {
  protected readonly authentification = inject(AuthentificationService);
  protected readonly notifications = inject(NotificationService);
  protected readonly theme = inject(ThemeService);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
  protected readonly menuOuvert = signal(false);
  /** Chemin de la page ouverte, sans les paramètres. */
  protected readonly page = signal('');
  /** Initiales affichées dans la pastille du compte, par exemple « SB ». */
  protected readonly initiales = computed(() =>
    (this.authentification.nomComplet() ?? '')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((mot) => mot[0].toUpperCase())
      .join('') || '?',
  );
 
  constructor() {
    effect(() => {
      if (this.authentification.utilisateurId() !== null) {
        untracked(() => this.notifications.actualiserNonLues());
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
 