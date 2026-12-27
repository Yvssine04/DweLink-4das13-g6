import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { from, switchMap } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthentificationService } from './authentification.service';

/** Ces services lisent l'utilisateur dans le token : ils n'ont pas besoin de l'en-tête. */
const IDENTITE_DANS_LE_TOKEN = ['/api/pharmacies', '/api/notifications', '/api/utilisateurs', '/api/demandes-pharmacien', '/api/reservations', '/api/dons', '/api/controles-dons', '/api/remises-solidaires'];

/**
 * Ajoute à chaque appel vers la Gateway le token Keycloak et, pour les services qui l'attendent en en-tête,
 * l'identifiant DweLink de l'utilisateur.
 * /api/auth/** est public et géré par user-service : il ne reçoit rien.
 */
export const authentificationIntercepteur: HttpInterceptorFn = (requete, suivant) => {
  const versGateway = requete.url.startsWith(environment.apiUrl + '/');
  const routePublique = requete.url.startsWith(environment.apiUrl + '/api/auth/');
  if (!versGateway || routePublique) {
    return suivant(requete);
  }

  const authentification = inject(AuthentificationService);
  return from(authentification.obtenirToken()).pipe(
    switchMap((token) => {
      const entetes: Record<string, string> = {};
      if (token) {
        entetes['Authorization'] = `Bearer ${token}`;
      }
      const utilisateurId = authentification.utilisateurId();
      const enTeteInutile = IDENTITE_DANS_LE_TOKEN.some((chemin) => requete.url.startsWith(environment.apiUrl + chemin));
      if (utilisateurId !== null && !enTeteInutile) {
        entetes['X-Utilisateur-Id'] = String(utilisateurId);
      }
      return suivant(requete.clone({ setHeaders: entetes }));
    }),
  );
};
