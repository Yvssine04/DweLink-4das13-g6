import { registerLocaleData } from '@angular/common';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import localeFr from '@angular/common/locales/fr';
import { ApplicationConfig, LOCALE_ID, inject, provideAppInitializer, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withComponentInputBinding, withInMemoryScrolling } from '@angular/router';
import { provideKeycloak } from 'keycloak-angular';
import Keycloak from 'keycloak-js';
import { environment } from '../environments/environment';
import { routes } from './app.routes';
import { authentificationIntercepteur } from './securite/authentification.intercepteur';
import { erreurIntercepteur } from './securite/erreur.intercepteur';
import { initialiserKeycloak } from './securite/initialisation-keycloak';

registerLocaleData(localeFr);

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideKeycloak({ config: environment.keycloak }),
    provideAppInitializer(() => initialiserKeycloak(inject(Keycloak))),
    provideRouter(routes, withComponentInputBinding(), withInMemoryScrolling({ scrollPositionRestoration: 'top' })),
    provideHttpClient(withInterceptors([erreurIntercepteur, authentificationIntercepteur])),
    { provide: LOCALE_ID, useValue: 'fr' },
  ],
};
