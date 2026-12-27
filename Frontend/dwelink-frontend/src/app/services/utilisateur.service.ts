import { HttpClient, HttpContext } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import {
  AuthReponse, DecisionDemandeRequete, DemandePharmacien, DemandePharmacienRequete,
  InscriptionRequete, Justificatif, Profil, ProfilRequete,
  StatutCompte, StatutDemande, TypeJustificatif, Utilisateur,
} from '../modeles/utilisateur.modele';
import { SANS_MESSAGE } from '../securite/erreur.intercepteur';

/**
 * user-service.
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

  listerUtilisateurs(): Observable<Utilisateur[]> {
    return this.http.get<Utilisateur[]>(`${this.url}/utilisateurs`);
  }

  changerStatut(id: number, statut: StatutCompte): Observable<Profil> {
    return this.http.patch<Profil>(`${this.url}/utilisateurs/${id}/statut`, { statut });
  }

  mesDemandesPharmacien(): Observable<DemandePharmacien[]> {
    return this.http.get<DemandePharmacien[]>(`${this.url}/demandes-pharmacien/mes-demandes`);
  }

  deposerDemandePharmacien(requete: DemandePharmacienRequete): Observable<DemandePharmacien> {
    return this.http.post<DemandePharmacien>(`${this.url}/demandes-pharmacien`, requete);
  }

  ajouterJustificatif(demandeId: number, type: TypeJustificatif, fichier: File): Observable<Justificatif> {
    const formData = new FormData();
    formData.append('type', type);
    formData.append('file', fichier);
    return this.http.post<Justificatif>(`${this.url}/demandes-pharmacien/${demandeId}/justificatifs`, formData);
  }

  telechargerJustificatif(demandeId: number, justificatifId: number): Observable<Blob> {
    return this.http.get(`${this.url}/demandes-pharmacien/${demandeId}/justificatifs/${justificatifId}/fichier`, {
      responseType: 'blob',
    });
  }

  listerDemandesPharmacien(statut?: StatutDemande): Observable<DemandePharmacien[]> {
    const params = statut ? `?statut=${statut}` : '';
    return this.http.get<DemandePharmacien[]>(`${this.url}/demandes-pharmacien${params}`);
  }

  deciderDemande(demandeId: number, requete: DecisionDemandeRequete): Observable<DemandePharmacien> {
    return this.http.patch<DemandePharmacien>(`${this.url}/demandes-pharmacien/${demandeId}/decision`, requete);
  }
}
