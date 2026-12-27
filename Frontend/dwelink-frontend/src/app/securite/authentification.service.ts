import { HttpBackend, HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { firstValueFrom, timeout } from 'rxjs';
import { environment } from '../../environments/environment';

export type Role = 'ADMIN' | 'PHARMACIEN' | 'DONATEUR';

/** Claims du token Keycloak utilisés par l'interface. */
interface ClaimsDweLink {
  /** Date d'expiration du token, en secondes. */
  exp: number;
  utilisateurId?: number;
  preferred_username?: string;
  given_name?: string;
  family_name?: string;
  email?: string;
  resource_access?: Record<string, { roles: string[] } | undefined>;
}

/** Réponse de Keycloak ; les mêmes noms servent de clés dans sessionStorage. */
interface Tokens {
  access_token: string;
  refresh_token: string;
}

/** Client Keycloak qui porte les rôles ADMIN et PHARMACIEN. */
const CLIENT_ROLES = 'pharmacy-service';
const URL_KEYCLOAK = `${environment.keycloak.url}/realms/${environment.keycloak.realm}/protocol/openid-connect`;
const DELAI_REPONSE_MS = 8000;
const MARGE_EXPIRATION_MS = 30_000;

/** Lit le contenu du token. La signature est vérifiée par la Gateway et les microservices, pas ici. */
function lireClaims(token: string): ClaimsDweLink | null {
  try {
    const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const octets = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(octets));
  } catch {
    return null;
  }
}

function lireTokens(): Tokens | null {
  const access_token = sessionStorage.getItem('access_token');
  const refresh_token = sessionStorage.getItem('refresh_token');
  return access_token && refresh_token ? { access_token, refresh_token } : null;
}

function messageConnexion(erreur: unknown): string {
  if (!(erreur instanceof HttpErrorResponse) || erreur.status === 0 || erreur.status >= 500) {
    return "Keycloak est indisponible. Vérifiez qu'il est démarré (port 8180), puis réessayez.";
  }
  switch (erreur.error?.error_description) {
    case 'Invalid user credentials':
      return 'Identifiant ou mot de passe incorrect.';
    case 'Account disabled':
      return 'Ce compte est désactivé. Contactez un administrateur.';
    default:
      return 'Keycloak a refusé la connexion. Contactez un administrateur.';
  }
}

/** Session Keycloak : connexion par identifiant et mot de passe, renouvellement du token, déconnexion. */
@Injectable({ providedIn: 'root' })
export class AuthentificationService {
  /** Sans intercepteurs : ces appels vont à Keycloak et gèrent leurs propres erreurs. */
  private readonly http = new HttpClient(inject(HttpBackend));
  private readonly router = inject(Router);

  private readonly tokens = signal<Tokens | null>(lireTokens());
  private renouvellement: Promise<void> | null = null;

  private readonly claims = computed<ClaimsDweLink | null>(() => {
    const tokens = this.tokens();
    return tokens ? lireClaims(tokens.access_token) : null;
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
  private readonly rolesUserService = computed<string[]>(() => this.claims()?.resource_access?.['user-service']?.roles ?? []);
  readonly estAdmin = computed(() => this.roles().includes('ADMIN'));
  readonly estPharmacien = computed(() => this.roles().includes('PHARMACIEN'));
  readonly estDonateur = computed(() => this.rolesUserService().includes('DONATEUR'));
  /** Un visiteur voit aussi les liens de don : ils mènent à la page de connexion. */
  readonly peutProposerDon = computed(() => !this.estConnecte() || this.estDonateur());
  /** Seul un patient réserve : reservation-service refuse les autres rôles (403). */
  readonly peutReserver = computed(() => !this.estAdmin() && !this.estPharmacien() && !this.estDonateur());
  readonly libelleRole = computed(() => {
    if (this.estAdmin()) return 'Administrateur';
    if (this.estPharmacien()) return 'Pharmacien';
    if (this.estDonateur()) return 'Donateur';
    return 'Patient';
  });

  aUnDesRoles(roles: Role[]): boolean {
    return roles.some((role) => (role === 'DONATEUR' ? this.estDonateur() : this.roles().includes(role)));
  }

  /** Ouvre la session. En cas d'échec, l'erreur levée contient un message à afficher. */
  async connecter(identifiant: string, motDePasse: string): Promise<void> {
    try {
      this.enregistrer(
        await this.appeler<Tokens>('token', { grant_type: 'password', username: identifiant, password: motDePasse }),
      );
    } catch (erreur) {
      throw new Error(messageConnexion(erreur));
    }
  }

  /** Session refusée par le backend : ouvre la page de connexion, puis revient sur la page demandée. */
  async seConnecter(chemin = '/'): Promise<void> {
    this.enregistrer(null);
    if (!chemin.startsWith('/connexion')) {
      await this.router.navigate(['/connexion'], { queryParams: { retour: chemin } });
    }
  }

  async seDeconnecter(): Promise<void> {
    const tokens = this.tokens();
    if (tokens) {
      try {
        await this.appeler('logout', { refresh_token: tokens.refresh_token });
      } catch {
        // Keycloak injoignable : la session est tout de même fermée dans le navigateur
      }
    }
    this.enregistrer(null);
    // Rechargement complet : efface les données de l'utilisateur gardées en mémoire
    window.location.assign('/');
  }

  /** Renvoie un token valide, renouvelé s'il expire dans moins de 30 secondes. */
  async obtenirToken(): Promise<string | undefined> {
    const claims = this.claims();
    if (claims && claims.exp * 1000 - Date.now() < MARGE_EXPIRATION_MS) {
      // Plusieurs requêtes simultanées partagent le même renouvellement
      this.renouvellement ??= this.renouveler().finally(() => (this.renouvellement = null));
      await this.renouvellement;
    }
    return this.tokens()?.access_token;
  }

  private async renouveler(): Promise<void> {
    const anciens = this.tokens();
    if (!anciens) return;
    let nouveaux: Tokens | null;
    try {
      nouveaux = await this.appeler<Tokens>('token', {
        grant_type: 'refresh_token',
        refresh_token: anciens.refresh_token,
      });
    } catch (erreur) {
      const sessionTerminee = erreur instanceof HttpErrorResponse && erreur.status >= 400 && erreur.status < 500;
      // Keycloak injoignable : on garde la session, le renouvellement sera retenté à la prochaine requête
      if (!sessionTerminee) return;
      nouveaux = null;
    }
    // L'utilisateur a pu se déconnecter ou se reconnecter pendant l'appel
    if (this.tokens() === anciens) this.enregistrer(nouveaux);
  }

  private enregistrer(tokens: Tokens | null): void {
    if (tokens) {
      sessionStorage.setItem('access_token', tokens.access_token);
      sessionStorage.setItem('refresh_token', tokens.refresh_token);
    } else {
      sessionStorage.removeItem('access_token');
      sessionStorage.removeItem('refresh_token');
    }
    this.tokens.set(tokens);
  }

  private appeler<T>(action: 'token' | 'logout', champs: Record<string, string>): Promise<T> {
    const corps = new URLSearchParams({ client_id: environment.keycloak.clientId, ...champs });
    return firstValueFrom(
      this.http
        .post<T>(`${URL_KEYCLOAK}/${action}`, corps.toString(), {
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        })
        .pipe(timeout(DELAI_REPONSE_MS)),
    );
  }
}
