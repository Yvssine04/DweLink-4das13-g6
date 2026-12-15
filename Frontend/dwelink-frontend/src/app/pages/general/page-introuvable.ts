import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-page-introuvable',
  imports: [RouterLink],
  template: `
    <div class="etat">
      <h1>Page introuvable</h1>
      <p>Cette adresse ne correspond à aucune page de DweLink.</p>
      <a routerLink="/" class="bouton">Aller à l'accueil</a>
    </div>
  `,
})
export class PageIntrouvable {}
