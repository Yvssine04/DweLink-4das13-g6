import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthentificationService, Role } from './authentification.service';

/** Réserve une route aux utilisateurs connectés et, si des rôles sont donnés, à ceux qui en ont au moins un. */
export function connexionGarde(...roles: Role[]): CanActivateFn {
  return (_route, etat) => {
    const authentification = inject(AuthentificationService);
    const router = inject(Router);
    if (!authentification.estConnecte()) {
      return router.createUrlTree(['/connexion'], { queryParams: { retour: etat.url } });
    }
    if (roles.length > 0 && !authentification.aUnDesRoles(roles)) {
      return router.createUrlTree(['/acces-refuse']);
    }
    return true;
  };
}
