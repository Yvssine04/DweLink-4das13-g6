import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Reservation, STATUTS_RESERVATION, StatutReservation } from '../../modeles/reservation.modele';
import { Etat, EtatListe } from '../../partage/etat-liste';
import { LibellePipe } from '../../partage/libelle.pipe';
import { ReferentielService } from '../../partage/referentiel.service';
import { Statut } from '../../partage/statut';
import { plusRecentsDabord } from '../../partage/tri';
import { ReservationService } from '../../services/reservation.service';
 
type Tri = 'recentes' | 'anciennes' | 'montant';
 
const ICONES: Record<StatutReservation, string> = {
  EN_ATTENTE: 'bi-hourglass-split',
  CONFIRMEE: 'bi-qr-code',
  TERMINEE: 'bi-bag-check-fill',
  REFUSEE: 'bi-x-octagon-fill',
  ANNULEE: 'bi-slash-circle',
  EXPIREE: 'bi-clock-history',
};
 
/** Petit mot rassurant affiché sur chaque carte, selon le statut. */
const MOTS_DOUX: Record<StatutReservation, { icone: string; texte: string }> = {
  EN_ATTENTE: { icone: 'bi-cup-hot', texte: 'Votre pharmacie étudie votre demande.' },
  CONFIRMEE: { icone: 'bi-heart', texte: "C'est prêt, on vous attend." },
  TERMINEE: { icone: 'bi-flower1', texte: 'Prenez soin de vous.' },
  REFUSEE: { icone: 'bi-signpost-split', texte: 'Une autre pharmacie peut peut-être vous aider.' },
  ANNULEE: { icone: 'bi-arrow-repeat', texte: 'Vous pouvez refaire une demande à tout moment.' },
  EXPIREE: { icone: 'bi-arrow-repeat', texte: 'Le délai est passé, vous pouvez refaire une demande.' },
};
 
const STATUTS_EN_COURS: StatutReservation[] = ['EN_ATTENTE', 'CONFIRMEE'];
 
@Component({
  selector: 'app-mes-reservations',
  imports: [DatePipe, DecimalPipe, FormsModule, RouterLink, EtatListe, LibellePipe, Statut],
  template: `
    <section class="bandeau-page">
      <div class="bandeau-page-texte">
        <span class="surtitre-clair"><i class="bi bi-person-heart" aria-hidden="true"></i>Espace patient</span>
        <h1>Mes réservations</h1>
        <p>Suivez vos demandes en temps réel et présentez votre code de retrait en pharmacie.</p>
        <div class="bandeau-page-chips">
          <a routerLink="/reservations/nouvelle" class="chip-action"><i class="bi bi-bag-plus-fill" aria-hidden="true"></i>Nouvelle réservation</a>
          @if (etat() === 'pret') {
            <span><i class="bi bi-hourglass-split" aria-hidden="true"></i>{{ nombreEnCours() }} / 3 en cours</span>
            @if (compte('CONFIRMEE') > 0) {
              <span class="chip-alerte"><i class="bi bi-bell-fill" aria-hidden="true"></i>{{ compte('CONFIRMEE') }} à retirer</span>
            }
          }
        </div>
      </div>
      <img src="illustrations/patient.svg" alt="" width="420" height="260">
    </section>
 
    @if (etat() === 'pret' && toutes().length > 0) {
      <div class="tuiles-stat">
        <button type="button" class="tuile tuile-bleue" [class.actif]="statut() === ''" (click)="statut.set('')">
          <i class="bi bi-receipt tuile-fond" aria-hidden="true"></i>
          <span class="tuile-icone" aria-hidden="true"><i class="bi bi-receipt"></i></span>
          <strong>{{ toutes().length }}</strong>
          <span class="tuile-libelle">Réservations</span>
        </button>
        <button type="button" class="tuile tuile-orange" [class.actif]="statut() === 'EN_ATTENTE'" (click)="statut.set('EN_ATTENTE')">
          <i class="bi bi-hourglass-split tuile-fond" aria-hidden="true"></i>
          <span class="tuile-icone" aria-hidden="true"><i class="bi bi-hourglass-split"></i></span>
          <strong>{{ compte('EN_ATTENTE') }}</strong>
          <span class="tuile-libelle">En attente de réponse</span>
        </button>
        <button type="button" class="tuile tuile-verte" [class.actif]="statut() === 'CONFIRMEE'" (click)="statut.set('CONFIRMEE')">
          <i class="bi bi-qr-code tuile-fond" aria-hidden="true"></i>
          <span class="tuile-icone" aria-hidden="true"><i class="bi bi-qr-code"></i></span>
          <strong>{{ compte('CONFIRMEE') }}</strong>
          <span class="tuile-libelle">À retirer</span>
        </button>
        <button type="button" class="tuile tuile-sombre" [class.actif]="statut() === 'TERMINEE'" (click)="statut.set('TERMINEE')">
          <i class="bi bi-bag-check-fill tuile-fond" aria-hidden="true"></i>
          <span class="tuile-icone" aria-hidden="true"><i class="bi bi-bag-check-fill"></i></span>
          <strong>{{ compte('TERMINEE') }}</strong>
          <span class="tuile-libelle">Retirées</span>
        </button>
      </div>
 
      <section class="barre-filtres" aria-label="Filtres">
        <div class="segments" role="group" aria-label="Statut">
          <button type="button" class="segment" [attr.aria-pressed]="statut() === ''" (click)="statut.set('')">
            <i class="bi bi-grid-fill" aria-hidden="true"></i>Tous <span class="segment-nombre">{{ toutes().length }}</span>
          </button>
          @for (s of statuts; track s) {
            @if (compte(s) > 0) {
              <button type="button" [class]="'segment segment-' + s" [attr.aria-pressed]="statut() === s" (click)="statut.set(s)">
                <span class="segment-point" aria-hidden="true"></span>{{ s | libelle }} <span class="segment-nombre">{{ compte(s) }}</span>
              </button>
            }
          }
        </div>
        <label class="recherche-pilule">
          <span class="masque">Rechercher</span>
          <i class="bi bi-search" aria-hidden="true"></i>
          <input type="search" placeholder="RES-12 ou médicament" [ngModel]="recherche()" (ngModelChange)="recherche.set($event)">
        </label>
      </section>
 
      <div class="barre-secondaire">
        <p class="discret" role="status"><strong>{{ reservations().length }}</strong> réservation(s) affichée(s)</p>
        <div class="barre-secondaire-champs">
          <label class="select-pilule">
            <span class="masque">Pharmacie</span>
            <i class="bi bi-shop" aria-hidden="true"></i>
            <select [ngModel]="pharmacie()" (ngModelChange)="pharmacie.set($event)">
              <option [ngValue]="null">Toutes les pharmacies</option>
              @for (p of pharmaciesUtilisees(); track p) { <option [ngValue]="p">{{ referentiel.nomPharmacie(p) }}</option> }
            </select>
          </label>
          <label class="select-pilule">
            <span class="masque">Trier par</span>
            <i class="bi bi-sort-down" aria-hidden="true"></i>
            <select [ngModel]="tri()" (ngModelChange)="tri.set($event)">
              <option value="recentes">Plus récentes</option>
              <option value="anciennes">Plus anciennes</option>
              <option value="montant">Montant le plus élevé</option>
            </select>
          </label>
          @if (filtreActif()) {
            <button type="button" class="bouton-lien" (click)="reinitialiser()"><i class="bi bi-x-circle" aria-hidden="true"></i>Effacer</button>
          }
        </div>
      </div>
    }
 
    <app-etat-liste [etat]="etat()" [vide]="toutes().length === 0" messageVide="Vous n'avez encore aucune réservation." (reessayer)="charger()" />
    @if (etat() === 'pret' && toutes().length > 0 && reservations().length === 0) {
      <p class="etat">Aucune réservation ne correspond à ces filtres.</p>
    }
 
    <div class="resa-grille-v2">
      @for (r of reservations(); track r.id) {
        <a [class]="'resa-carte-v2 resa-' + r.statut" [routerLink]="['/reservations', r.id]">
          <div class="resa-v2-entete">
            <span class="resa-v2-icone" aria-hidden="true"><i [class]="'bi ' + icone(r.statut)"></i></span>
            <div class="resa-v2-titre">
              <strong>RES-{{ r.id }}</strong>
              <span><i class="bi bi-shop" aria-hidden="true"></i>{{ referentiel.nomPharmacie(r.pharmacieId) }}</span>
            </div>
            <app-statut [valeur]="r.statut" />
          </div>
 
          <ol class="resa-v2-progression" [class.arretee]="avancement(r) === 0" aria-label="Progression">
            <li [class.fait]="avancement(r) >= 1 || avancement(r) === 0">Envoyée</li>
            <li [class.fait]="avancement(r) >= 2">Confirmée</li>
            <li [class.fait]="avancement(r) >= 3">Retirée</li>
          </ol>
 
          <ul class="resa-v2-medicaments">
            @for (l of r.lignes.slice(0, 2); track l.id) {
              <li><span class="resa-v2-qte">{{ l.quantite }}×</span><span>{{ l.nomMedicament }}</span></li>
            }
            @if (r.lignes.length > 2) { <li class="discret">+ {{ r.lignes.length - 2 }} autre(s) médicament(s)</li> }
          </ul>
 
          @if (r.statut === 'CONFIRMEE' && r.codeRetrait) {
            <p class="resa-v2-code"><i class="bi bi-qr-code-scan" aria-hidden="true"></i><span>Code de retrait</span><strong>{{ r.codeRetrait }}</strong></p>
          }
 
          <p class="resa-v2-mot"><i [class]="'bi ' + motDoux(r.statut).icone" aria-hidden="true"></i>{{ motDoux(r.statut).texte }}</p>
 
          <div class="resa-v2-pied">
            <span><i class="bi bi-calendar3" aria-hidden="true"></i>{{ r.dateCreation | date: 'd MMM, HH:mm' }}</span>
            <strong>{{ total(r) | number: '1.3-3' }} DT</strong>
            <span class="resa-v2-fleche" aria-hidden="true"><i class="bi bi-arrow-right"></i></span>
          </div>
        </a>
      }
    </div>
  `,
})
export class MesReservations implements OnInit {
  private readonly reservationService = inject(ReservationService);
  protected readonly referentiel = inject(ReferentielService);
 
  protected readonly statuts = STATUTS_RESERVATION;
  protected readonly etat = signal<Etat>('chargement');
  protected readonly toutes = signal<Reservation[]>([]);
 
  // Filtres appliqués dans le navigateur, sur toutes les réservations du patient
  protected readonly statut = signal<StatutReservation | ''>('');
  protected readonly pharmacie = signal<number | null>(null);
  protected readonly recherche = signal('');
  protected readonly tri = signal<Tri>('recentes');
 
  protected readonly pharmaciesUtilisees = computed(() => [...new Set(this.toutes().map((r) => r.pharmacieId))]);
  protected readonly nombreEnCours = computed(() => this.toutes().filter((r) => STATUTS_EN_COURS.includes(r.statut)).length);
  protected readonly filtreActif = computed(
    () => this.statut() !== '' || this.pharmacie() !== null || this.recherche().trim() !== '' || this.tri() !== 'recentes',
  );
 
  protected readonly reservations = computed(() => {
    const texte = this.recherche().trim().toLowerCase();
    const liste = this.toutes().filter(
      (r) =>
        (this.statut() === '' || r.statut === this.statut()) &&
        (this.pharmacie() === null || r.pharmacieId === this.pharmacie()) &&
        (texte === '' ||
          ('res-' + r.id).includes(texte) ||
          r.lignes.some((l) => l.nomMedicament.toLowerCase().includes(texte))),
    );
    const tri = this.tri();
    if (tri === 'montant') return liste.sort((a, b) => this.total(b) - this.total(a));
    const recentes = plusRecentsDabord(liste, 'dateCreation');
    return tri === 'anciennes' ? recentes.reverse() : recentes;
  });
 
  ngOnInit(): void {
    this.referentiel.chargerPharmacies();
    this.charger();
  }
 
  protected charger(): void {
    this.etat.set('chargement');
    this.toutes.set([]);
    this.reservationService.listerMesReservations().subscribe({
      next: (reservations) => {
        this.toutes.set(reservations);
        this.etat.set('pret');
      },
      error: () => this.etat.set('erreur'),
    });
  }
 
  protected compte(statut: StatutReservation): number {
    return this.toutes().filter((r) => r.statut === statut).length;
  }
 
  protected total(r: Reservation): number {
    return r.lignes.reduce((somme, l) => somme + l.quantite * l.prixUnitaire, 0);
  }
 
  /** 1 envoyée, 2 confirmée, 3 retirée ; 0 si la réservation s'est arrêtée (refusée, annulée, expirée). */
  protected avancement(r: Reservation): number {
    return ({ EN_ATTENTE: 1, CONFIRMEE: 2, TERMINEE: 3 } as Partial<Record<StatutReservation, number>>)[r.statut] ?? 0;
  }
 
  protected icone(statut: StatutReservation): string {
    return ICONES[statut];
  }
 
  protected motDoux(statut: StatutReservation): { icone: string; texte: string } {
    return MOTS_DOUX[statut];
  }
 
  protected reinitialiser(): void {
    this.statut.set('');
    this.pharmacie.set(null);
    this.recherche.set('');
    this.tri.set('recentes');
  }
}
 