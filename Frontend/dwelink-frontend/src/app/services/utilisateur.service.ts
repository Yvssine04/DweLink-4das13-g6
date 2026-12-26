import { HttpClient, HttpContext } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import {
  AuthReponse, InscriptionRequete, Profil, ProfilRequete, Utilisateur,
} from '../modeles/utilisateur.modele';
import { SANS_MESSAGE } from '../securite/erreur.intercepteur';

/**
 * user-service.
 *
 * Endpoints sans page sur le site pour le moment :
 * - PATCH /api/utilisateurs/{id}/statut
 * - POST et GET /api/demandes-pharmacien
 * - POST /api/demandes-pharmacien/{id}/justificatifs
 * - PATCH /api/demandes-pharmacien/{id}/decision
 *
 * POST /api/auth/login n'est pas utilisé : la connexion passe par Keycloak.
 */
@Injectable({ providedIn: 'root' })
export class UtilisateurService {
  private readonly http = inject(HttpClient);
  private readonly url = environment.apiUrl + '/api';

  inscrire(requete: InscriptionRequete): Observable<AuthReponse> {
    return this.http.post<AuthReponse>(`${this.url}/auth/register`, requete);
  }

  /** Profil de l'utilisateur connecté, lu dans son token. */
  monProfil(silencieux = false): Observable<Profil> {
    return this.http.get<Profil>(`${this.url}/utilisateurs/moi`, {
      context: new HttpContext().set(SANS_MESSAGE, silencieux),
    });
  }

  modifierMonProfil(requete: ProfilRequete): Observable<Profil> {
    return this.http.patch<Profil>(`${this.url}/utilisateurs/moi`, requete);
  }

  trouver(id: number, silencieux = false): Observable<Utilisateur> {
    return this.http.get<Utilisateur>(`${this.url}/utilisateurs/${id}`, {
      context: new HttpContext().set(SANS_MESSAGE, silencieux),
    });
  }
}
