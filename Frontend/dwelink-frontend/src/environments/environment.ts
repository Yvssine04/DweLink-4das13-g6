export const environment = {
  /** Toutes les requêtes passent par la Gateway. */
  apiUrl: 'http://localhost:5000',
  /** Images servies par catalog-service, proxifiées via la Gateway. */
  imagesUrl: 'http://localhost:5000/images',
  keycloak: {
    url: 'http://localhost:8180',
    realm: 'dwelink',
    clientId: 'gateway',
  },
};
