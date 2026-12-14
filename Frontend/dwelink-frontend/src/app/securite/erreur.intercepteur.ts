import { HttpContextToken, HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { environment } from '../../environments/environment';
import { MessageService } from '../partage/message.service';
import { AuthentificationService } from './authentification.service';

/** À activer sur une requête dont l'échec ne doit pas être affiché. */
export const SANS_MESSAGE = new HttpContextToken<boolean>(() => false);

const MESSAGES_PAR_DEFAUT: Record<number, string> = {
  0: 'Serveur injoignable. Vérifiez que la Gateway est démarrée (port 5000).',
  400: 'Données invalides.',
  401: 'Votre session a expiré. Reconnectez-vous.',
  403: 'Accès refusé.',
  404: 'Élément introuvable.',
  409: "Cette opération est impossible dans l'état actuel.",
  413: 'Le fichier est trop volumineux.',
  502: "Réponse invalide d'un service du backend.",
  503: 'Service indisponible. Réessayez plus tard.',
  504: 'Le service met trop de temps à répondre. Réessayez plus tard.',
};

interface CorpsErreur {
  message?: string;
  champs?: Record<string, string>;
  errors?: Record<string, string>;
  error?: string;
  path?: string;
}

/** Traduit une erreur HTTP en message lisible, à partir du JSON du backend quand il contient une explication. */
export function messageErreur(erreur: HttpErrorResponse): string {
  const defaut = MESSAGES_PAR_DEFAUT[erreur.status] ?? 'Une erreur est survenue sur le serveur. Réessayez plus tard.';
  const corps: CorpsErreur | null = typeof erreur.error === 'object' ? erreur.error : null;
  if (!corps || erreur.status === 0) {
    return defaut;
  }
  // champs : pharmacy, inventory et notification ; errors : user-service
  const champs = corps.champs ?? corps.errors;
  if (champs && !Array.isArray(champs)) {
    const details = Object.values(champs).join('. ');
    return details ? `Données invalides : ${details}.` : defaut;
  }
  // « path » signale l'erreur standard de Spring, dont « error » est en anglais (« Not Found »)
  const detail = corps.path ? corps.message : (corps.message ?? corps.error);
  if (!detail) {
    return defaut;
  }
  if (erreur.status === 403 && !/acc[eè]s refus/i.test(detail)) {
    return `Accès refusé. ${detail}`;
  }
  return detail;
}

const CLE_DERNIERE_RECONNEXION = 'dwelink.derniereReconnexion';
const DELAI_ENTRE_RECONNEXIONS_MS = 30_000;

/** Évite une boucle de redirections quand le backend refuse même un token neuf. */
function reconnexionPossible(): boolean {
  const derniere = Number(sessionStorage.getItem(CLE_DERNIERE_RECONNEXION) ?? 0);
  if (Date.now() - derniere < DELAI_ENTRE_RECONNEXIONS_MS) {
    return false;
  }
  sessionStorage.setItem(CLE_DERNIERE_RECONNEXION, String(Date.now()));
  return true;
}

/** Affiche toutes les erreurs HTTP ; une session expirée (401) renvoie vers la page de connexion. */
export const erreurIntercepteur: HttpInterceptorFn = (requete, suivant) => {
  const messages = inject(MessageService);
  const authentification = inject(AuthentificationService);
  const router = inject(Router);

  return suivant(requete).pipe(
    catchError((erreur: HttpErrorResponse) => {
      const routePublique = requete.url.startsWith(environment.apiUrl + '/api/auth/');
      if (!requete.context.get(SANS_MESSAGE)) {
        messages.erreur(messageErreur(erreur));
        if (erreur.status === 401 && !routePublique && reconnexionPossible()) {
          void authentification.seConnecter(router.url);
        }
      }
      return throwError(() => erreur);
    }),
  );
};
