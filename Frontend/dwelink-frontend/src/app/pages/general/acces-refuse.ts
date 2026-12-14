import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-acces-refuse',
  imports: [RouterLink],
  template: `
    <div class="etat">
      <h1>Accès refusé</h1>
      <p>Votre compte n'a pas le rôle nécessaire pour ouvrir cette page.</p>
      <a routerLink="/" class="bouton">Aller à l'accueil</a>
    </div>
  `,
})
export class AccesRefuse {}
