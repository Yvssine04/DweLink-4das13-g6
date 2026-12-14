import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import {
  AuthReponse, ConnexionRequete, ContactUtilisateur, InscriptionRequete, Utilisateur,
} from '../modeles/utilisateur.modele';

/**
 * user-service : seuls les endpoints utilisables via la Gateway sont branchés.
 *
 * NON BRANCHÉS, car user-service y exige son propre JWT alors que la Gateway n'accepte que les tokens Keycloak :
 * - GET et PATCH /api/utilisateurs/moi
 * - PATCH /api/utilisateurs/{id}/statut
 * - POST et GET /api/demandes-pharmacien
 * - POST /api/demandes-pharmacien/{id}/justificatifs
 * - PATCH /api/demandes-pharmacien/{id}/decision
 */
@Injectable({ providedIn: 'root' })
export class UtilisateurService {
  private readonly http = inject(HttpClient);
  private readonly url = environment.apiUrl + '/api';

  inscrire(requete: InscriptionRequete): Observable<AuthReponse> {
    return this.http.post<AuthReponse>(`${this.url}/auth/register`, requete);
  }

  verifierCompte(requete: ConnexionRequete): Observable<AuthReponse> {
    return this.http.post<AuthReponse>(`${this.url}/auth/login`, requete);
  }

  trouver(id: number): Observable<Utilisateur> {
    return this.http.get<Utilisateur>(`${this.url}/utilisateurs/${id}`);
  }

  trouverContact(id: number): Observable<ContactUtilisateur> {
    return this.http.get<ContactUtilisateur>(`${this.url}/utilisateurs/${id}/contact`);
  }
}
