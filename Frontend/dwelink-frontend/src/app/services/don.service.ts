import { HttpClient, HttpContext } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, forkJoin, map, of, switchMap } from 'rxjs';
import { environment } from '../../environments/environment';
import {
  ControleDon, ControleDonRequete, Don, DonRequete, PageDons, RemiseSolidaire, RemiseSolidaireRequete, StatutDon,
  CreationDonRequete, CreationControleDonRequete, CreationRemiseSolidaireRequete,
} from '../modeles/don.modele';
import { SANS_MESSAGE } from '../securite/erreur.intercepteur';
import { parametres } from './parametres';

@Injectable({ providedIn: 'root' })
export class DonService {
  private readonly http = inject(HttpClient);
  private readonly url = environment.apiUrl + '/api/dons';
  private readonly urlControles = environment.apiUrl + '/api/controles-dons';
  private readonly urlRemises = environment.apiUrl + '/api/remises-solidaires';

  // Dons

  listerMesDons(): Observable<Don[]> {
    return this.http.get<Don[]>(`${this.url}/mes-dons`);
  }

  /** Toujours paginé : sans paramètre « page », le backend renvoie une simple liste. */
  rechercher(pharmacieId: number | null, statut: StatutDon | '', page: number): Observable<PageDons> {
    return this.http.get<PageDons>(this.url, { params: parametres({ pharmacieId, statut, page }) });
  }

  /** Tous les dons d'une pharmacie : le backend pagine sans trier, il faut donc toutes les pages pour les ordonner. */
  listerPourPharmacie(pharmacieId: number, statut: StatutDon | ''): Observable<Don[]> {
    return this.rechercher(pharmacieId, statut, 0).pipe(
      switchMap((premiere) => {
        if (premiere.totalPages <= 1) return of(premiere.content);
        const suivantes = Array.from({ length: premiere.totalPages - 1 }, (_, i) => this.rechercher(pharmacieId, statut, i + 1));
        return forkJoin(suivantes).pipe(map((pages) => [premiere, ...pages].flatMap((page) => page.content)));
      }),
    );
  }

  /** Nombre de dons, de toutes les pharmacies ou d'une seule (aucun message si donation-service est arrêté). */
  compter(statut: StatutDon, pharmacieId: number | null = null): Observable<number> {
    return this.http
      .get<PageDons>(this.url, {
        params: parametres({ pharmacieId, statut, page: 0 }),
        context: new HttpContext().set(SANS_MESSAGE, true),
      })
      .pipe(map((page) => page.totalElements));
  }

  trouver(id: number): Observable<Don> {
    return this.http.get<Don>(`${this.url}/${id}`);
  }

  creer(requete: CreationDonRequete): Observable<Don> {
    return this.http.post<Don>(this.url, requete);
  }

  modifier(id: number, requete: DonRequete): Observable<Don> {
    return this.http.put<Don>(`${this.url}/${id}`, requete);
  }

  supprimer(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }

  annuler(id: number): Observable<Don> {
    return this.http.patch<Don>(`${this.url}/${id}/annuler`, null);
  }

  decider(id: number, statut: 'ACCEPTE' | 'REFUSE'): Observable<Don> {
    return this.http.patch<Don>(`${this.url}/${id}/decision`, { statut });
  }

  marquerRecu(id: number): Observable<Don> {
    return this.http.patch<Don>(`${this.url}/${id}/reception`, null);
  }

  ajouterControleAuDon(donId: number, requete: CreationControleDonRequete): Observable<ControleDon> {
    return this.http.post<ControleDon>(`${this.url}/${donId}/controle`, requete);
  }

  ajouterRemiseAuDon(donId: number, requete: CreationRemiseSolidaireRequete): Observable<RemiseSolidaire> {
    return this.http.post<RemiseSolidaire>(`${this.url}/${donId}/remises`, requete);
  }

  // Contrôles

  listerControles(): Observable<ControleDon[]> {
    return this.http.get<ControleDon[]>(this.urlControles);
  }

  trouverControle(id: number): Observable<ControleDon> {
    return this.http.get<ControleDon>(`${this.urlControles}/${id}`);
  }

  creerControle(requete: ControleDonRequete): Observable<ControleDon> {
    return this.http.post<ControleDon>(this.urlControles, requete);
  }

  modifierControle(id: number, requete: ControleDonRequete): Observable<ControleDon> {
    return this.http.put<ControleDon>(`${this.urlControles}/${id}`, requete);
  }

  supprimerControle(id: number): Observable<void> {
    return this.http.delete<void>(`${this.urlControles}/${id}`);
  }

  // Remises solidaires

  listerRemises(): Observable<RemiseSolidaire[]> {
    return this.http.get<RemiseSolidaire[]>(this.urlRemises);
  }

  trouverRemise(id: number): Observable<RemiseSolidaire> {
    return this.http.get<RemiseSolidaire>(`${this.urlRemises}/${id}`);
  }

  creerRemise(requete: RemiseSolidaireRequete): Observable<RemiseSolidaire> {
    return this.http.post<RemiseSolidaire>(this.urlRemises, requete);
  }

  modifierRemise(id: number, requete: RemiseSolidaireRequete): Observable<RemiseSolidaire> {
    return this.http.put<RemiseSolidaire>(`${this.urlRemises}/${id}`, requete);
  }

  supprimerRemise(id: number): Observable<void> {
    return this.http.delete<void>(`${this.urlRemises}/${id}`);
  }
}
