import { Injectable, computed, inject, signal } from '@angular/core';
import { KEYCLOAK_EVENT_SIGNAL } from 'keycloak-angular';
import Keycloak from 'keycloak-js';
import { environment } from '../../environments/environment';

export type Role = 'ADMIN' | 'PHARMACIEN';

/** Claims du token Keycloak utilisés par l'interface. */
interface ClaimsDweLink {
  utilisateurId?: number;
  preferred_username?: string;
  given_name?: string;
  family_name?: string;
  email?: string;
  resource_access?: Record<string, { roles: string[] } | undefined>;
}

/** Client Keycloak qui porte les rôles ADMIN et PHARMACIEN. */
const CLIENT_ROLES = 'pharmacy-service';

@Injectable({ providedIn: 'root' })
export class AuthentificationService {
  private readonly keycloak = inject(Keycloak);
  private readonly evenements = inject(KEYCLOAK_EVENT_SIGNAL);

  private readonly claims = computed<ClaimsDweLink | null>(() => {
    this.evenements(); // recalcul à chaque événement Keycloak (connexion, renouvellement, déconnexion)
    return this.keycloak.authenticated ? (this.keycloak.tokenParsed as ClaimsDweLink) : null;
  });

  readonly estConnecte = computed(() => this.claims() !== null);
  /** Identifiant DweLink (user-service), distinct de l'identifiant Keycloak. */
  readonly utilisateurId = computed(() => this.claims()?.utilisateurId ?? null);
  readonly email = computed(() => this.claims()?.email ?? '');
  readonly identifiant = computed(() => this.claims()?.preferred_username ?? '');
  readonly nomComplet = computed(() => {
    const claims = this.claims();
    return [claims?.given_name, claims?.family_name].filter(Boolean).join(' ') || this.identifiant();
  });
  private readonly roles = computed<string[]>(() => this.claims()?.resource_access?.[CLIENT_ROLES]?.roles ?? []);
  readonly estAdmin = computed(() => this.roles().includes('ADMIN'));
  readonly estPharmacien = computed(() => this.roles().includes('PHARMACIEN'));
  readonly libelleRole = computed(() => {
    if (this.estAdmin()) return 'Administrateur';
    if (this.estPharmacien()) return 'Pharmacien';
    return 'Patient / donateur';
  });

  /** Dernier échec de connexion à Keycloak, affiché sur la page de connexion. */
  readonly erreurConnexion = signal('');

  aUnDesRoles(roles: Role[]): boolean {
    return roles.some((role) => this.roles().includes(role));
  }

  async seConnecter(chemin = '/'): Promise<void> {
    this.erreurConnexion.set('');
    try {
      // Sans cette vérification, le navigateur quitterait DweLink pour une page d'erreur réseau
      await fetch(`${environment.keycloak.url}/realms/${environment.keycloak.realm}`, { mode: 'no-cors' });
      await this.keycloak.login({ redirectUri: window.location.origin + chemin });
    } catch {
      this.erreurConnexion.set(
        "Keycloak est injoignable. Vérifiez qu'il est démarré (port 8180), puis rechargez la page.",
      );
    }
  }

  seDeconnecter(): Promise<void> {
    return this.keycloak.logout({ redirectUri: window.location.origin + '/' });
  }

  /** Renvoie un token valide, renouvelé s'il expire dans moins de 30 secondes. */
  async obtenirToken(): Promise<string | undefined> {
    if (!this.keycloak.authenticated) return undefined;
    try {
      await this.keycloak.updateToken(30);
    } catch {
      // Session Keycloak terminée : la requête recevra un 401, traité par l'intercepteur d'erreurs.
    }
    return this.keycloak.token;
  }
}
