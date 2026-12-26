import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { Profil, ProfilRequete } from '../modeles/utilisateur.modele';
import { MODELES, Tenue } from '../partage/personnage';
import { AuthentificationService } from '../securite/authentification.service';
import { UtilisateurService } from './utilisateur.service';

/**
 * Profil de l'utilisateur connecté, partagé entre l'en-tête et la page « Mon profil ».
 * Le nom du token Keycloak ne change pas quand le profil est modifié : on affiche donc celui de user-service.
 */
@Injectable({ providedIn: 'root' })
export class ProfilService {
  private readonly utilisateurService = inject(UtilisateurService);
  private readonly authentification = inject(AuthentificationService);

  private readonly dernierProfil = signal<Profil | null>(null);
  /** Nul si le profil chargé est celui d'une session précédente. */
  readonly profil = computed(() => {
    const profil = this.dernierProfil();
    return profil?.id === this.authentification.utilisateurId() ? profil : null;
  });
  readonly nomComplet = computed(() => {
    const profil = this.profil();
    return profil ? `${profil.prenom} ${profil.nom}` : this.authentification.nomComplet();
  });
  readonly tenue = computed<Tenue>(() => {
    if (this.authentification.estAdmin()) return 'administrateur';
    if (this.authentification.estPharmacien()) return 'pharmacien';
    return this.authentification.estDonateur() ? 'donateur' : 'patient';
  });

  /** Augmente à chaque choix, pour relire localStorage. */
  private readonly choix = signal(0);
  /** Numéro du personnage choisi, gardé dans ce navigateur pour chaque utilisateur. */
  readonly personnage = computed(() => {
    this.choix();
    const numero = Number(localStorage.getItem(this.cle()) ?? 0);
    return MODELES[numero] ? numero : 0;
  });

  charger(silencieux = false): Observable<Profil> {
    return this.utilisateurService.monProfil(silencieux).pipe(tap((profil) => this.dernierProfil.set(profil)));
  }

  modifier(requete: ProfilRequete): Observable<Profil> {
    return this.utilisateurService.modifierMonProfil(requete).pipe(tap((profil) => this.dernierProfil.set(profil)));
  }

  choisirPersonnage(numero: number): void {
    localStorage.setItem(this.cle(), String(numero));
    this.choix.update((n) => n + 1);
  }

  private cle(): string {
    return `dwelink-personnage-${this.authentification.utilisateurId()}`;
  }
}
