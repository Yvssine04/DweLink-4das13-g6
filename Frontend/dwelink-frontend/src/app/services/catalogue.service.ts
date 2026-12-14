import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import {
  CompositionRequete, Medicament, MedicamentModification, MedicamentRequete, PrincipeActif, PrincipeActifRequete,
} from '../modeles/catalogue.modele';
import { parametres } from './parametres';

@Injectable({ providedIn: 'root' })
export class CatalogueService {
  private readonly http = inject(HttpClient);
  private readonly url = environment.apiUrl + '/api/medicaments';
  private readonly urlPrincipes = environment.apiUrl + '/api/principes-actifs';

  rechercher(q = '', categorie = '', laboratoire = ''): Observable<Medicament[]> {
    return this.http.get<Medicament[]>(this.url, { params: parametres({ q, categorie, laboratoire }) });
  }

  trouver(id: number): Observable<Medicament> {
    return this.http.get<Medicament>(`${this.url}/${id}`);
  }

  listerEquivalents(id: number): Observable<Medicament[]> {
    return this.http.get<Medicament[]>(`${this.url}/${id}/equivalents`);
  }

  creer(requete: MedicamentRequete): Observable<Medicament> {
    return this.http.post<Medicament>(this.url, requete);
  }

  modifier(id: number, requete: MedicamentModification): Observable<Medicament> {
    return this.http.put<Medicament>(`${this.url}/${id}`, requete);
  }

  retirer(id: number): Observable<Medicament> {
    return this.http.patch<Medicament>(`${this.url}/${id}/retrait`, null);
  }

  ajouterComposition(id: number, requete: CompositionRequete): Observable<Medicament> {
    return this.http.post<Medicament>(`${this.url}/${id}/compositions`, requete);
  }

  supprimerComposition(id: number, compositionId: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}/compositions/${compositionId}`);
  }

  ajouterImage(id: number, fichier: File): Observable<Medicament> {
    const corps = new FormData();
    corps.append('file', fichier);
    return this.http.post<Medicament>(`${this.url}/${id}/image`, corps);
  }

  supprimerImage(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}/image`);
  }

  rechercherPrincipesActifs(q = ''): Observable<PrincipeActif[]> {
    return this.http.get<PrincipeActif[]>(this.urlPrincipes, { params: parametres({ q }) });
  }

  creerPrincipeActif(requete: PrincipeActifRequete): Observable<PrincipeActif> {
    return this.http.post<PrincipeActif>(this.urlPrincipes, requete);
  }
}
