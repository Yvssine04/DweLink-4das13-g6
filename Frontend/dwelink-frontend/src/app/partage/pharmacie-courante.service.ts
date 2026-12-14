import { Injectable, inject } from '@angular/core';
import { AuthentificationService } from '../securite/authentification.service';

/**
 * Pharmacie sur laquelle travaille le pharmacien. Aucun endpoint ne renvoie « mes pharmacies » :
 * l'identifiant choisi est mémorisé dans le navigateur, séparément pour chaque utilisateur.
 */
@Injectable({ providedIn: 'root' })
export class PharmacieCouranteService {
  private readonly authentification = inject(AuthentificationService);

  lire(): number | null {
    return Number(localStorage.getItem(this.cle())) || null;
  }

  choisir(id: number): void {
    localStorage.setItem(this.cle(), String(id));
  }

  private cle(): string {
    return `dwelink.pharmacie.${this.authentification.utilisateurId() ?? 'inconnu'}`;
  }
}
