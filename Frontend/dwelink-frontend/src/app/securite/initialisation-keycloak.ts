import Keycloak from 'keycloak-js';

const ATTENTE_MAX_MS = 6000;

/**
 * Retrouve une session Keycloak existante, sans obliger à se connecter (l'accueil est public).
 *
 * keycloak-js attend sans limite la réponse de son iframe : si Keycloak est arrêté ou refuse
 * http://localhost:4200, l'application resterait blanche. Passé le délai, elle s'affiche sans session.
 */
export async function initialiserKeycloak(keycloak: Keycloak): Promise<void> {
  const initialisation = keycloak
    .init({
      onLoad: 'check-sso',
      silentCheckSsoRedirectUri: window.location.origin + '/silent-check-sso.html',
      checkLoginIframe: false,
      pkceMethod: 'S256',
    })
    .then(() => undefined)
    .catch((erreur: unknown) => console.error('Keycloak est indisponible', erreur));

  const delai = new Promise<void>((resoudre) => setTimeout(resoudre, ATTENTE_MAX_MS));
  await Promise.race([initialisation, delai]);
}
