import { HttpClient, HttpContext } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { HistoriqueStatut, Reservation, ReservationRequete, StatutReservation } from '../modeles/reservation.modele';
import { ContactPatient } from '../modeles/utilisateur.modele';
import { SANS_MESSAGE } from '../securite/erreur.intercepteur';
import { parametres } from './parametres';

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

  /** silencieux : aucun message affiché si le service est arrêté. */
  listerPourPharmacie(pharmacieId: number, statut: StatutReservation | '' = '', silencieux = false): Observable<Reservation[]> {
    return this.http.get<Reservation[]>(this.url, {
      params: parametres({ pharmacieId, statut }),
      context: new HttpContext().set(SANS_MESSAGE, silencieux),
    });
  }

  trouver(id: number): Observable<Reservation> {
    return this.http.get<Reservation>(`${this.url}/${id}`);
  }

  listerHistorique(id: number): Observable<HistoriqueStatut[]> {
    return this.http.get<HistoriqueStatut[]>(`${this.url}/${id}/historique`);
  }

  /** Coordonnées du patient, réservées aux membres de la pharmacie. Aucun message affiché en cas d'erreur. */
  trouverPatient(id: number): Observable<ContactPatient> {
    return this.http.get<ContactPatient>(`${this.url}/${id}/patient`, {
      context: new HttpContext().set(SANS_MESSAGE, true),
    });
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
