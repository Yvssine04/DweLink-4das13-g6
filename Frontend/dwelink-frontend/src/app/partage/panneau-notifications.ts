import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { NotificationDweLink } from '../modeles/notification.modele';
import { AuthentificationService } from '../securite/authentification.service';
import { NotificationService } from '../services/notification.service';
import { apparenceNotification, ilYa, lienNotification } from './notification-apparence';
import { plusRecentsDabord } from './tri';

type Filtre = 'toutes' | 'non-lues';

/** Nombre de notifications montrées dans le panneau ; la page /notifications garde la liste complète. */
const NOMBRE_AFFICHE = 10;

/**
 * Panneau déroulant sous la cloche de l'en-tête, comme sur les réseaux sociaux :
 * il montre les dernières notifications, et un clic ouvre la page concernée.
 */
@Component({
  selector: 'app-panneau-notifications',
  imports: [RouterLink],
  template: `
    <details name="menu" class="notif-menu" #panneau (toggle)="basculer(panneau)">
      <summary class="cloche" [attr.aria-label]="'Notifications, ' + service.nonLues() + ' non lues'">
        <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor"
             stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 8-3 8h18s-3-1-3-8M10 20a2 2 0 0 0 4 0" />
        </svg>
        @if (service.nonLues() > 0) {
          <span class="badge">{{ service.nonLues() > 99 ? '99+' : service.nonLues() }}</span>
        }
      </summary>

      <div class="notif-panneau" role="dialog" aria-label="Notifications">
        <div class="notif-entete">
          <h2>Notifications</h2>
          @if (service.nonLues() > 0) {
            <button type="button" class="notif-tout-lire" (click)="toutLire()">
              <i class="bi bi-check2-all" aria-hidden="true"></i>Tout marquer comme lu
            </button>
          }
        </div>

        <div class="notif-onglets" role="group" aria-label="Filtrer les notifications">
          <button type="button" [attr.aria-pressed]="filtre() === 'toutes'" (click)="filtre.set('toutes')">Toutes</button>
          <button type="button" [attr.aria-pressed]="filtre() === 'non-lues'" (click)="filtre.set('non-lues')">
            Non lues @if (nombreNonLues() > 0) { <span>{{ nombreNonLues() }}</span> }
          </button>
        </div>

        <div class="notif-liste">
          @if (liste() === null) {
            @for (i of [1, 2, 3]; track i) {
              <div class="notif-squelette" aria-hidden="true"><span></span><span><i></i><i></i></span></div>
            }
          } @else if (visibles().length === 0) {
            <div class="notif-vide">
              <span aria-hidden="true"><i class="bi" [class.bi-bell-slash]="filtre() === 'toutes'" [class.bi-check2-circle]="filtre() === 'non-lues'"></i></span>
              <strong>{{ filtre() === 'toutes' ? 'Aucune notification' : 'Vous avez tout lu' }}</strong>
              <small>Les nouvelles notifications apparaîtront ici.</small>
            </div>
          } @else {
            @for (n of visibles(); track n.id) {
              <button type="button" class="notif-item" [class.non-lue]="!n.lue" (click)="ouvrir(n, panneau)">
                <span class="notif-icone" aria-hidden="true">
                  <i [class]="'bi ' + apparence(n).icone"></i>
                  <span class="notif-etat" [class.notif-etat-rouge]="apparence(n).alerte"><i [class]="'bi ' + apparence(n).etat"></i></span>
                </span>
                <span class="notif-texte">
                  <strong>{{ n.titre }}</strong>
                  <span class="notif-message">{{ n.message }}</span>
                  <small>{{ ilYa(n.dateCreation) }}</small>
                </span>
                @if (!n.lue) { <span class="notif-point" aria-label="Non lue"></span> }
              </button>
            }
          }
        </div>

        <a routerLink="/notifications" class="notif-pied" (click)="panneau.open = false">
          Voir toutes les notifications <i class="bi bi-arrow-right" aria-hidden="true"></i>
        </a>
      </div>
    </details>
  `,
})
export class PanneauNotifications {
  protected readonly service = inject(NotificationService);
  private readonly authentification = inject(AuthentificationService);
  private readonly router = inject(Router);

  protected readonly filtre = signal<Filtre>('toutes');
  /** null tant que la liste n'est pas chargée. */
  protected readonly liste = signal<NotificationDweLink[] | null>(null);
  protected readonly nombreNonLues = computed(() => (this.liste() ?? []).filter((n) => !n.lue).length);
  protected readonly visibles = computed(() =>
    (this.liste() ?? []).filter((n) => this.filtre() === 'toutes' || !n.lue).slice(0, NOMBRE_AFFICHE),
  );

  /** Charge les notifications à chaque ouverture du panneau. */
  protected basculer(panneau: HTMLDetailsElement): void {
    if (!panneau.open) return;
    this.service.lister().subscribe({
      next: (liste) => this.liste.set(plusRecentsDabord(liste, 'dateCreation')),
      error: () => this.liste.set([]),
    });
  }

  /** Marque la notification comme lue, ferme le panneau et ouvre la page liée. */
  protected ouvrir(notification: NotificationDweLink, panneau: HTMLDetailsElement): void {
    if (!notification.lue) {
      this.liste.update((liste) => (liste ?? []).map((n) => (n.id === notification.id ? { ...n, lue: true } : n)));
      this.service.marquerCommeLue(notification.id).subscribe({ error: () => {} });
    }
    panneau.open = false;
    this.router.navigateByUrl(this.lien(notification));
  }

  protected toutLire(): void {
    this.service.toutMarquerCommeLu().subscribe({
      next: () => this.liste.update((liste) => (liste ?? []).map((n) => ({ ...n, lue: true }))),
      error: () => {},
    });
  }

  protected readonly apparence = apparenceNotification;
  protected readonly ilYa = ilYa;

  private lien(n: NotificationDweLink): string {
    return lienNotification(n, this.authentification.estAdmin());
  }
}
