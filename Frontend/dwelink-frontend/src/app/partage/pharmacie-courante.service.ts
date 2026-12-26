import { Injectable, inject, signal } from '@angular/core';
import { AuthentificationService } from '../securite/authentification.service';

/**
 * Dernière pharmacie ouverte dans l'espace pharmacien. Elle est mémorisée dans le navigateur,
 * séparément pour chaque utilisateur, et rouverte par défaut à la visite suivante.
 */
@Injectable({ providedIn: 'root' })
export class PharmacieCouranteService {
  private readonly authentification = inject(AuthentificationService);

  /** Pharmacie ouverte en ce moment. */
  readonly id = signal<number | null>(this.lire());

  lire(): number | null {
    return Number(localStorage.getItem(this.cle())) || null;
  }

  choisir(id: number): void {
    localStorage.setItem(this.cle(), String(id));
    this.id.set(id);
  }

  private cle(): string {
    return `dwelink.pharmacie.${this.authentification.utilisateurId() ?? 'inconnu'}`;
  }
}
