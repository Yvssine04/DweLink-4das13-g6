import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { HistoriqueStatut, Reservation, ReservationRequete, StatutReservation } from '../modeles/reservation.modele';
import { parametres } from './parametres';

/** L'utilisateur est identifié par l'en-tête X-User-Id, ajouté par l'intercepteur. */
@Injectable({ providedIn: 'root' })
export class ReservationService {
  private readonly http = inject(HttpClient);
  private readonly url = environment.apiUrl + '/api/reservations';

  creer(requete: ReservationRequete): Observable<Reservation> {
    return this.http.post<Reservation>(this.url, requete);
  }

  listerMesReservations(statut: StatutReservation | '' = ''): Observable<Reservation[]> {
    return this.http.get<Reservation[]>(`${this.url}/mes-reservations`, { params: parametres({ statut }) });
  }

  listerPourPharmacie(pharmacieId: number, statut: StatutReservation | '' = ''): Observable<Reservation[]> {
    return this.http.get<Reservation[]>(this.url, { params: parametres({ pharmacieId, statut }) });
  }

  trouver(id: number): Observable<Reservation> {
    return this.http.get<Reservation>(`${this.url}/${id}`);
  }

  listerHistorique(id: number): Observable<HistoriqueStatut[]> {
    return this.http.get<HistoriqueStatut[]>(`${this.url}/${id}/historique`);
  }

  annuler(id: number): Observable<Reservation> {
    return this.http.patch<Reservation>(`${this.url}/${id}/annuler`, null);
  }

  confirmer(id: number): Observable<Reservation> {
    return this.http.patch<Reservation>(`${this.url}/${id}/confirmer`, null);
  }

  refuser(id: number, motif: string): Observable<Reservation> {
    return this.http.patch<Reservation>(`${this.url}/${id}/refuser`, { motif });
  }

  terminer(id: number, codeRetrait: string): Observable<Reservation> {
    return this.http.patch<Reservation>(`${this.url}/${id}/terminer`, { codeRetrait });
  }
}
