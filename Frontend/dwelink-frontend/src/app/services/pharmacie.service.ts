import { HttpClient, HttpContext } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import {
  Garde, GardeRequete, Horaire, HoraireRequete, Membre, Pharmacie, PharmacieMembre, PharmacieProche,
  PharmacieRequete, StatistiquesPharmacies, StatutMembre, StatutPharmacie, VerificationMembre,
} from '../modeles/pharmacie.modele';
import { SANS_MESSAGE } from '../securite/erreur.intercepteur';
import { parametres } from './parametres';

@Injectable({ providedIn: 'root' })
export class PharmacieService {
  private readonly http = inject(HttpClient);
  private readonly url = environment.apiUrl + '/api/pharmacies';

  /** Pharmacies à valider, affichées par le bouton et le menu de l'espace admin. */
  readonly nombreEnAttente = signal(0);

  /** Réservé au rôle ADMIN. */
  actualiserEnAttente(): void {
    this.trouverStatistiques().subscribe({
      next: ({ parStatut }) => this.nombreEnAttente.set(parStatut?.EN_ATTENTE ?? 0),
      error: () => this.nombreEnAttente.set(0),
    });
  }

  /** Le backend ne renvoie que les pharmacies validées. */
  rechercher(ville = '', deGarde = false): Observable<Pharmacie[]> {
    return this.http.get<Pharmacie[]>(this.url, { params: parametres({ ville, deGarde }) });
  }

  rechercherProches(lat: number, lng: number, rayonKm: number): Observable<PharmacieProche[]> {
    return this.http.get<PharmacieProche[]>(`${this.url}/proches`, { params: parametres({ lat, lng, rayonKm }) });
  }

  /**
   * Pharmacies dont l'utilisateur connecté est titulaire ou membre actif, tous statuts confondus.
   * inclureEnAttente ajoute celles qu'il a demandé à rejoindre : à ne pas utiliser pour choisir une pharmacie à gérer.
   */
  listerMesPharmacies(inclureEnAttente = false): Observable<PharmacieMembre[]> {
    return this.http.get<PharmacieMembre[]>(`${this.url}/mes-pharmacies`, { params: parametres({ inclureEnAttente }) });
  }

  /** Réservé au rôle ADMIN. Sans statut : toutes les pharmacies. */
  listerPourAdmin(statut: StatutPharmacie | '' = ''): Observable<Pharmacie[]> {
    return this.http.get<Pharmacie[]>(`${this.url}/admin`, { params: parametres({ statut }) });
  }

  /** Réservé au rôle ADMIN. */
  listerEnAttente(): Observable<Pharmacie[]> {
    return this.http.get<Pharmacie[]>(`${this.url}/en-attente`);
  }

  /** Réservé au rôle ADMIN. Un échec est signalé par le tableau de bord, sans message général. */
  trouverStatistiques(): Observable<StatistiquesPharmacies> {
    return this.http.get<StatistiquesPharmacies>(`${this.url}/statistiques`, {
      context: new HttpContext().set(SANS_MESSAGE, true),
    });
  }

  trouver(id: number): Observable<Pharmacie> {
    return this.http.get<Pharmacie>(`${this.url}/${id}`);
  }

  creer(requete: PharmacieRequete): Observable<Pharmacie> {
    return this.http.post<Pharmacie>(this.url, requete);
  }

  modifier(id: number, requete: PharmacieRequete): Observable<Pharmacie> {
    return this.http.put<Pharmacie>(`${this.url}/${id}`, requete);
  }

  changerStatut(id: number, statut: StatutPharmacie): Observable<Pharmacie> {
    return this.http.patch<Pharmacie>(`${this.url}/${id}/statut`, { statut });
  }

  listerHoraires(id: number): Observable<Horaire[]> {
    return this.http.get<Horaire[]>(`${this.url}/${id}/horaires`);
  }

  remplacerHoraires(id: number, horaires: HoraireRequete[]): Observable<Horaire[]> {
    return this.http.put<Horaire[]>(`${this.url}/${id}/horaires`, horaires);
  }

  /** Gardes passées et à venir, triées par date de début. */
  listerGardes(id: number): Observable<Garde[]> {
    return this.http.get<Garde[]>(`${this.url}/${id}/gardes`);
  }

  ajouterGarde(id: number, requete: GardeRequete): Observable<Garde> {
    return this.http.post<Garde>(`${this.url}/${id}/gardes`, requete);
  }

  demanderAdhesion(id: number): Observable<Membre> {
    return this.http.post<Membre>(`${this.url}/${id}/membres`, null);
  }

  listerMembres(id: number): Observable<Membre[]> {
    return this.http.get<Membre[]>(`${this.url}/${id}/membres`);
  }

  verifierMembre(id: number, utilisateurId: number): Observable<VerificationMembre> {
    return this.http.get<VerificationMembre>(`${this.url}/${id}/membres/verifier`, {
      params: parametres({ utilisateurId }),
    });
  }

  deciderMembre(id: number, membreId: number, statut: StatutMembre): Observable<Membre> {
    return this.http.patch<Membre>(`${this.url}/${id}/membres/${membreId}`, { statut });
  }

  retirerMembre(id: number, membreId: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}/membres/${membreId}`);
  }
}
