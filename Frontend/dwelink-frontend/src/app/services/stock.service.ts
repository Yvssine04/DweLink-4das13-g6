import { HttpClient, HttpContext } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import {
  ArticleStock, ArticleStockModification, ArticleStockRequete, Disponibilite, Lot, LotRequete,
  Mouvement, MouvementRequete, StatutLot,
} from '../modeles/stock.modele';
import { SANS_MESSAGE } from '../securite/erreur.intercepteur';
import { parametres } from './parametres';

/** POST /api/stock/reservations est interne (prévu pour reservation-service) : il n'est pas appelé ici. */
@Injectable({ providedIn: 'root' })
export class StockService {
  private readonly http = inject(HttpClient);
  private readonly url = environment.apiUrl + '/api/articles-stock';

  rechercherDisponibilite(medicamentId: number, lat: number, lng: number, rayonKm: number): Observable<Disponibilite[]> {
    return this.http.get<Disponibilite[]>(`${environment.apiUrl}/api/disponibilite`, {
      params: parametres({ medicamentId, lat, lng, rayonKm }),
    });
  }

  /** silencieux : aucun message affiché si le service est arrêté. */
  lister(pharmacieId: number, silencieux = false): Observable<ArticleStock[]> {
    return this.http.get<ArticleStock[]>(this.url, {
      params: parametres({ pharmacieId }),
      context: new HttpContext().set(SANS_MESSAGE, silencieux),
    });
  }

  trouver(id: string): Observable<ArticleStock> {
    return this.http.get<ArticleStock>(`${this.url}/${id}`);
  }

  creer(requete: ArticleStockRequete): Observable<ArticleStock> {
    return this.http.post<ArticleStock>(this.url, requete);
  }

  modifier(id: string, requete: ArticleStockModification): Observable<ArticleStock> {
    return this.http.patch<ArticleStock>(`${this.url}/${id}`, requete);
  }

  supprimer(id: string): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }

  ajouterLot(id: string, requete: LotRequete): Observable<Lot> {
    return this.http.post<Lot>(`${this.url}/${id}/lots`, requete);
  }

  changerStatutLot(lotId: string, statut: StatutLot): Observable<Lot> {
    return this.http.patch<Lot>(`${environment.apiUrl}/api/lots/${lotId}/statut`, { statut });
  }

  enregistrerMouvement(id: string, requete: MouvementRequete): Observable<Mouvement[]> {
    return this.http.post<Mouvement[]>(`${this.url}/${id}/mouvements`, requete);
  }

  listerMouvements(id: string): Observable<Mouvement[]> {
    return this.http.get<Mouvement[]>(`${this.url}/${id}/mouvements`);
  }
}
