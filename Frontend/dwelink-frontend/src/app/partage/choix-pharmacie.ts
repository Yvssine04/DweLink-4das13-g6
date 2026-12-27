import { Component, OnInit, inject, input, output, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PharmacieMembre } from '../modeles/pharmacie.modele';
import { PharmacieService } from '../services/pharmacie.service';
import { Etat, EtatListe } from './etat-liste';
import { LibellePipe } from './libelle.pipe';
import { PharmacieCouranteService } from './pharmacie-courante.service';
import { Statut } from './statut';
import { plusRecentsDabord } from './tri';

/** Bandeau de l'espace pharmacien : liste les pharmacies de l'utilisateur et transmet à la page celle qu'il choisit. */
@Component({
  selector: 'app-choix-pharmacie',
  imports: [RouterLink, EtatListe, LibellePipe, Statut],
  template: `
    <app-etat-liste [etat]="etat()" (reessayer)="charger()" />
    @if (etat() === 'pret') {
      @if (pharmacies().length === 0) {
        <section class="carte">
          <p>Vous n'êtes rattaché à aucune pharmacie.</p>
          <p class="aide">
            @if (lienCreation()) {
              <a routerLink="/pharmacien/pharmacies/nouvelle">Créez votre pharmacie</a>,
            } @else {
              Créez votre pharmacie,
            }
            ou demandez à rejoindre une équipe
            depuis la fiche d'une <a routerLink="/pharmacies">pharmacie existante</a>.
          </p>
        </section>
      } @else {
        <div class="choix-pharmacie" role="group" aria-label="Mes pharmacies">
          @for (p of pharmacies(); track p.id) {
            <button type="button" class="carte" [attr.aria-pressed]="p.id === choix()" (click)="choisir(p)">
              <strong>{{ p.nom }}</strong> <app-statut [valeur]="p.statut" />
              <span class="discret">Pharmacie n° {{ p.id }}, {{ p.ville }}. Votre rôle : {{ p.role | libelle }}</span>
            </button>
          }
        </div>
      }
    }
  `,
})
export class ChoixPharmacie implements OnInit {
  private readonly pharmacieService = inject(PharmacieService);
  private readonly courante = inject(PharmacieCouranteService);

  /** À désactiver si la page affiche déjà un bouton « Créer une pharmacie ». */
  readonly lienCreation = input(true);
  readonly choisie = output<PharmacieMembre>();

  protected readonly etat = signal<Etat>('chargement');
  protected readonly pharmacies = signal<PharmacieMembre[]>([]);
  protected readonly choix = signal<number | null>(null);

  ngOnInit(): void {
    this.charger();
  }

  /** Ouvre la dernière pharmacie utilisée, sinon la plus récente déjà validée, sinon la première de la liste. */
  protected charger(): void {
    this.etat.set('chargement');
    this.pharmacieService.listerMesPharmacies().subscribe({
      next: (liste) => {
        const pharmacies = plusRecentsDabord(liste);
        this.pharmacies.set(pharmacies);
        this.etat.set('pret');
        const derniere = this.courante.lire();
        const pharmacie = pharmacies.find((p) => p.id === derniere)
          ?? pharmacies.find((p) => p.statut === 'VALIDEE') ?? pharmacies[0];
        if (pharmacie) this.choisir(pharmacie);
      },
      error: () => this.etat.set('erreur'),
    });
  }

  protected choisir(pharmacie: PharmacieMembre): void {
    if (pharmacie.id === this.choix()) return;
    this.choix.set(pharmacie.id);
    this.courante.choisir(pharmacie.id);
    this.choisie.emit(pharmacie);
  }
}
