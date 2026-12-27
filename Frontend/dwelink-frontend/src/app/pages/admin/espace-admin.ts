import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { PharmacieService } from '../../services/pharmacie.service';

/** Cadre commun aux pages d'administration : un menu à part, à gauche, et la page ouverte à droite. */
@Component({
  selector: 'app-espace-admin',
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  template: `
    <div class="admin">
      <aside class="admin-menu">
        <p class="admin-menu-titre"><span class="admin-bouclier"><i class="bi bi-shield-lock-fill" aria-hidden="true"></i></span><span>Espace admin<small>Gestion de DweLink</small></span></p>
        <nav aria-label="Administration">
          @for (l of liens; track l.chemin) {
            <a [routerLink]="l.chemin" routerLinkActive="actif" ariaCurrentWhenActive="page">
              <i [class]="'bi ' + l.icone" aria-hidden="true"></i><span>{{ l.titre }}</span>
              @if (l.chemin === '/admin/pharmacies' && pharmacies.nombreEnAttente() > 0) {
                <b class="admin-compteur" [attr.aria-label]="pharmacies.nombreEnAttente() + ' en attente'">{{ pharmacies.nombreEnAttente() }}</b>
              }
            </a>
          }
        </nav>
        <a routerLink="/" class="admin-retour"><i class="bi bi-arrow-left" aria-hidden="true"></i><span>Retour au site</span></a>
      </aside>
      <div class="admin-page"><router-outlet /></div>
    </div>
  `,
})
export class EspaceAdmin {
  protected readonly pharmacies = inject(PharmacieService);
  protected readonly liens = [
    { chemin: '/admin/tableau-de-bord', icone: 'bi-bar-chart-line', titre: 'Tableau de bord' },
    { chemin: '/admin/pharmacies', icone: 'bi-patch-check', titre: 'Pharmacies' },
    { chemin: '/admin/demandes-pharmacien', icone: 'bi-file-earmark-medical', titre: 'Demandes pharmacien' },
    { chemin: '/admin/utilisateurs', icone: 'bi-people', titre: 'Utilisateurs' },
    { chemin: '/admin/medicaments', icone: 'bi-capsule', titre: 'Ajouter un médicament' },
    { chemin: '/admin/notifications', icone: 'bi-megaphone', titre: 'Envoyer une notification' },
  ];

  constructor() {
    this.pharmacies.actualiserEnAttente();
  }
}
