import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthentificationService } from '../securite/authentification.service';
 
@Component({
  selector: 'app-pied-page',
  imports: [RouterLink],
  template: `
    <footer class="pied-page">
      <div class="pied-contenu">
        <div>
          <a routerLink="/" class="marque" aria-label="DweLink, accueil">
            <img src="symbole.png" alt="" width="36" height="36">
            <span><span class="marque-bleu">Dwe</span><span class="marque-vert">Link</span></span>
          </a>
          <p>DweLink, le lien entre patients, donateurs et pharmacies.</p>
          <p>Trouvez un médicament, réservez-le en pharmacie et donnez ce qui ne vous sert plus.</p>
        </div>
        <nav aria-label="Médicaments">
          <h2>Médicaments</h2>
          <ul>
            <li><a routerLink="/medicaments">Catalogue</a></li>
            <li><a routerLink="/disponibilite">Où trouver un médicament</a></li>
            <li><a routerLink="/principes-actifs">Principes actifs</a></li>
          </ul>
        </nav>
        <nav aria-label="Services">
          <h2>Services</h2>
          <ul>
            <li><a routerLink="/pharmacies">Pharmacies</a></li>
            <li><a routerLink="/reservations/nouvelle">Réserver</a></li>
            @if (authentification.peutProposerDon()) { <li><a routerLink="/dons/nouveau">Proposer un don</a></li> }
          </ul>
        </nav>
        <nav aria-label="Compte">
          <h2>Compte</h2>
          <ul>
            <li><a routerLink="/connexion">Connexion</a></li>
            <li><a routerLink="/inscription">Inscription</a></li>
            <li><a routerLink="/notifications">Notifications</a></li>
          </ul>
        </nav>
      </div>
      <div class="pied-bas">
        <span>© 2026 DweLink</span>
        <span>Projet Architecture Web Distribuée, 4DAS13, groupe 6, 2026-2027</span>
      </div>
    </footer>
  `,
})
export class PiedPage {
  protected readonly authentification = inject(AuthentificationService);
}
 