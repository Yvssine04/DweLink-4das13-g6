import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthentificationService } from '../../securite/authentification.service';

@Component({
  selector: 'app-accueil',
  imports: [RouterLink],
  templateUrl: './accueil.html',
})
export class Accueil {
  protected readonly authentification = inject(AuthentificationService);
}
