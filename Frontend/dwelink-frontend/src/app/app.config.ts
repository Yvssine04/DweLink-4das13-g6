import { registerLocaleData } from '@angular/common';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import localeFr from '@angular/common/locales/fr';
import { ApplicationConfig, LOCALE_ID, inject, provideAppInitializer, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withComponentInputBinding, withInMemoryScrolling } from '@angular/router';
import { routes } from './app.routes';
import { authentificationIntercepteur } from './securite/authentification.intercepteur';
import { AuthentificationService } from './securite/authentification.service';
import { erreurIntercepteur } from './securite/erreur.intercepteur';

registerLocaleData(localeFr);

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // Après un rechargement de page : renouvelle la session si besoin, avant que les gardes de route la lisent
    provideAppInitializer(() => inject(AuthentificationService).obtenirToken()),
    provideRouter(routes, withComponentInputBinding(), withInMemoryScrolling({ scrollPositionRestoration: 'top' })),
    provideHttpClient(withInterceptors([erreurIntercepteur, authentificationIntercepteur])),
    { provide: LOCALE_ID, useValue: 'fr' },
  ],
};
