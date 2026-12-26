import { Component, computed, effect, inject, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { PharmacieCouranteService } from '../../partage/pharmacie-courante.service';
import { ResumePharmacieService } from '../../partage/resume-pharmacie.service';

/** Cadre commun aux pages du pharmacien : le même menu à gauche que l'espace admin, et la page ouverte à droite. */
@Component({
  selector: 'app-espace-pharmacien',
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  template: `
    <div class="admin admin-haut">
      <aside class="admin-menu">
        <p class="admin-menu-titre"><span class="admin-bouclier"><i class="bi bi-briefcase-fill" aria-hidden="true"></i></span><span>Espace pharmacien<small>Vos pharmacies</small></span></p>
        <nav #nav aria-label="Espace pharmacien">
          @for (l of liens; track l.chemin) {
            <a #lien [routerLink]="l.chemin" routerLinkActive="actif" ariaCurrentWhenActive="page" (isActiveChange)="$event && centrer(nav, lien)">
              <i [class]="'bi ' + l.icone" aria-hidden="true"></i><span>{{ l.titre }}</span>
            </a>
          }
        </nav>
        @if (courante.id() !== null) {
          <section class="resume-jour" aria-labelledby="resume-titre">
            <h2 id="resume-titre">À faire</h2>
            @for (r of resume(); track r.titre) {
              <a [routerLink]="r.chemin" [queryParams]="r.filtre" [class.a-faire]="r.nombre">
                <i [class]="'bi ' + r.icone" aria-hidden="true"></i><span>{{ r.titre }}</span><b>{{ r.nombre ?? '–' }}</b>
              </a>
            }
          </section>
        }
        <a routerLink="/" class="admin-retour"><i class="bi bi-arrow-left" aria-hidden="true"></i><span>Retour au site</span></a>
      </aside>
      <div class="admin-page"><router-outlet /></div>
    </div>
  `,
})
export class EspacePharmacien {
  protected readonly liens = [
    { chemin: '/pharmacien/pharmacie', icone: 'bi-shop-window', titre: 'Mes pharmacies' },
    { chemin: '/pharmacien/stock', icone: 'bi-boxes', titre: 'Stock et lots' },
    { chemin: '/pharmacien/reservations', icone: 'bi-inbox', titre: 'Réservations reçues' },
    { chemin: '/pharmacien/dons', icone: 'bi-heart', titre: 'Dons proposés' },
    { chemin: '/pharmacien/controles', icone: 'bi-clipboard2-check', titre: 'Contrôles des dons' },
    { chemin: '/pharmacien/remises', icone: 'bi-hand-thumbs-up', titre: 'Remises solidaires' },
  ];

  protected readonly courante = inject(PharmacieCouranteService);
  private readonly resumePharmacie = inject(ResumePharmacieService);
  protected readonly resume = computed(() => {
    const r = this.resumePharmacie.resume();
    return [
      { titre: 'Demandes', icone: 'bi-inbox-fill', nombre: r.aTraiter, chemin: '/pharmacien/reservations', filtre: { statut: 'EN_ATTENTE' } },
      { titre: 'À retirer', icone: 'bi-qr-code', nombre: r.aRetirer, chemin: '/pharmacien/reservations', filtre: { statut: 'CONFIRMEE' } },
      { titre: 'Stock faible', icone: 'bi-exclamation-triangle-fill', nombre: r.stockFaible, chemin: '/pharmacien/stock', filtre: { filtre: 'faible' } },
      { titre: 'Dons', icone: 'bi-heart-fill', nombre: r.dons, chemin: '/pharmacien/dons', filtre: null },
    ];
  });

  constructor() {
    // L'utilisateur a pu changer depuis la dernière visite
    this.courante.id.set(this.courante.lire());
    effect(() => {
      this.courante.id();
      untracked(() => this.resumePharmacie.actualiser());
    });
    inject(Router)
      .events.pipe(filter((e) => e instanceof NavigationEnd), takeUntilDestroyed())
      .subscribe(() => this.resumePharmacie.actualiser());
  }

  /** Sur mobile, le menu défile de côté : la page ouverte doit rester visible. */
  protected centrer(nav: HTMLElement, lien: HTMLElement): void {
    const cadre = nav.getBoundingClientRect();
    const position = lien.getBoundingClientRect();
    nav.scrollLeft += position.left - cadre.left - (cadre.width - position.width) / 2;
  }
}
