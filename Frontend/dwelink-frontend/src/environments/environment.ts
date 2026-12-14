export const environment = {
  /** Toutes les requêtes passent par la Gateway. */
  apiUrl: 'http://localhost:5000',
  keycloak: {
    url: 'http://localhost:8180',
    realm: 'dwelink',
    clientId: 'gateway',
  },
};
