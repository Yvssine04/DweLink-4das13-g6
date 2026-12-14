import { HttpClient, HttpContext } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import {
  NotificationDweLink, NotificationRequete, Preference, PreferenceRequete, StatistiquesNotifications,
} from '../modeles/notification.modele';
import { SANS_MESSAGE } from '../securite/erreur.intercepteur';
import { parametres } from './parametres';

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly http = inject(HttpClient);
  private readonly url = environment.apiUrl + '/api/notifications';

  /** Nombre de non-lues, affiché par le badge de l'en-tête. */
  readonly nonLues = signal(0);

  lister(lue: boolean | null = null): Observable<NotificationDweLink[]> {
    return this.http.get<NotificationDweLink[]>(this.url, { params: parametres({ lue }) });
  }

  /** Met le badge à jour. Un échec reste silencieux : le badge ne doit pas gêner la navigation. */
  actualiserNonLues(): void {
    this.compterNonLues().subscribe({
      next: ({ nombre }) => this.nonLues.set(nombre),
      error: () => this.nonLues.set(0),
    });
  }

  compterNonLues(): Observable<{ nombre: number }> {
    return this.http.get<{ nombre: number }>(`${this.url}/non-lues/nombre`, {
      context: new HttpContext().set(SANS_MESSAGE, true),
    });
  }

  /** Réservé au rôle ADMIN. Un échec est signalé par le tableau de bord, sans message général. */
  trouverStatistiques(): Observable<StatistiquesNotifications> {
    return this.http.get<StatistiquesNotifications>(`${this.url}/statistiques`, {
      context: new HttpContext().set(SANS_MESSAGE, true),
    });
  }

  marquerCommeLue(id: string): Observable<NotificationDweLink> {
    return this.http.put<NotificationDweLink>(`${this.url}/${id}/lue`, null)
      .pipe(tap(() => this.actualiserNonLues()));
  }

  toutMarquerCommeLu(): Observable<void> {
    return this.http.put<void>(`${this.url}/tout-lu`, null).pipe(tap(() => this.nonLues.set(0)));
  }

  trouverPreferences(): Observable<Preference> {
    return this.http.get<Preference>(`${this.url}/preferences`);
  }

  modifierPreferences(requete: PreferenceRequete): Observable<Preference> {
    return this.http.put<Preference>(`${this.url}/preferences`, requete);
  }

  creer(requete: NotificationRequete): Observable<NotificationDweLink> {
    return this.http.post<NotificationDweLink>(this.url, requete);
  }
}
