import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Medicament, PrincipeActif } from '../../modeles/catalogue.modele';
import { Etat, EtatListe } from '../../partage/etat-liste';
import { MessageService } from '../../partage/message.service';
import { ReferentielService } from '../../partage/referentiel.service';
import { simplifier } from '../../partage/simplifier';
import { VisuelMedicament } from '../../partage/visuel-medicament';
import { AuthentificationService } from '../../securite/authentification.service';
import { CatalogueService } from '../../services/catalogue.service';

/** Principes actifs de A à Z, avec les médicaments qui en contiennent. */
@Component({
  selector: 'app-principes-actifs',
  imports: [EtatListe, FormsModule, RouterLink, VisuelMedicament],
  template: `
    <section class="bandeau-page">
      <div class="bandeau-page-texte">
        <span class="surtitre-clair"><i class="bi bi-eyedropper" aria-hidden="true"></i>Médicaments</span>
        <h1>Principes actifs</h1>
        <p>La substance qui soigne, et les médicaments qui en contiennent.</p>
        <div class="bandeau-page-chips">
          <a routerLink="/medicaments" class="chip-action"><i class="bi bi-grid" aria-hidden="true"></i>Catalogue</a>
          @if (etat() === 'pret') { <span><i class="bi bi-hexagon-half" aria-hidden="true"></i>{{ principes().length }} au total</span> }
        </div>
      </div>
      <img src="illustrations/medicaments.svg" alt="" width="420" height="260">
    </section>

    <div class="barre-annuaire">
      <label class="recherche-pilule">
        <span class="masque">Rechercher un principe actif</span>
        <i class="bi bi-search" aria-hidden="true"></i>
        <input type="search" placeholder="Paracétamol" [ngModel]="recherche()" (ngModelChange)="recherche.set($event)">
      </label>
      @if (authentification.estAdmin()) {
        <form class="dci-ajout" (ngSubmit)="creer()">
          <input name="nomDci" maxlength="150" placeholder="Nouveau principe actif" aria-label="Nouveau principe actif" [ngModel]="nomDci()" (ngModelChange)="nomDci.set($event)">
          <button class="bouton-valider" [disabled]="!nomDci().trim() || envoi()"><i class="bi bi-plus-lg" aria-hidden="true"></i>Ajouter</button>
        </form>
      }
    </div>

    <app-etat-liste [etat]="etat()" [vide]="trouves().length === 0" messageVide="Aucun principe actif trouvé." (reessayer)="charger()" />

    <div class="dci-grille">
      @for (p of trouves(); track p.id) {
        @let contenus = medicamentsDe(p.id);
        <article [class]="'dci teinte-' + ['ciel', 'menthe', 'peche', 'lavande'][$index % 4]" [style.--i]="$index">
          <header>
            <span class="dci-lettre" aria-hidden="true">{{ p.nomDci.charAt(0) }}</span>
            <div>
              <h2>{{ p.nomDci }}</h2>
              <small>{{ contenus.length || 'Aucun' }} médicament{{ contenus.length > 1 ? 's' : '' }}</small>
            </div>
            @if (contenus.length > visibles) {
              <button type="button" [attr.aria-expanded]="ouvert() === p.id" (click)="ouvert.set(ouvert() === p.id ? null : p.id)">
                {{ ouvert() === p.id ? 'Réduire' : 'Voir tout' }}<i class="bi bi-chevron-down" aria-hidden="true"></i>
              </button>
            }
          </header>
          <div class="dci-medicaments">
            @for (m of ouvert() === p.id ? contenus : contenus.slice(0, visibles); track m.id) {
              <a [routerLink]="['/medicaments', m.id]"><app-visuel-medicament [medicament]="m" /><span><strong>{{ m.nomCommercial }}</strong><small>{{ m.laboratoire }}</small></span><i class="bi bi-arrow-right" aria-hidden="true"></i></a>
            } @empty { <p>Aucun médicament du catalogue n'en contient.</p> }
            @if (contenus.length === 1) {
              <a class="dci-trouver" routerLink="/disponibilite" [queryParams]="{ medicamentId: contenus[0].id }"><i class="bi bi-geo-alt-fill" aria-hidden="true"></i>Trouver en pharmacie</a>
            }
          </div>
        </article>
      }
    </div>
  `,
})
export class PrincipesActifs implements OnInit {
  private readonly catalogueService = inject(CatalogueService);
  private readonly messages = inject(MessageService);
  private readonly referentiel = inject(ReferentielService);
  protected readonly authentification = inject(AuthentificationService);

  protected readonly recherche = signal('');
  protected readonly nomDci = signal('');
  protected readonly envoi = signal(false);
  protected readonly etat = signal<Etat>('chargement');
  protected readonly principes = signal<PrincipeActif[]>([]);
  /** Nombre de médicaments montrés avant « Voir tout ». */
  protected readonly visibles = 2;
  /** Principe actif dont tous les médicaments sont montrés. */
  protected readonly ouvert = signal<number | null>(null);

  protected readonly trouves = computed(() => {
    const recherche = simplifier(this.recherche());
    return this.principes()
      .filter((p) => simplifier(p.nomDci).includes(recherche))
      .sort((a, b) => a.nomDci.localeCompare(b.nomDci, 'fr'));
  });

  private readonly parPrincipe = computed(() => {
    const index = new Map<number, Medicament[]>();
    for (const m of this.referentiel.medicamentsActifs()) {
      for (const id of new Set(m.compositions.map((c) => c.principeActifId))) index.set(id, [...(index.get(id) ?? []), m]);
    }
    return index;
  });

  ngOnInit(): void {
    this.charger();
    this.referentiel.chargerMedicaments();
  }

  protected medicamentsDe(id: number): Medicament[] {
    return this.parPrincipe().get(id) ?? [];
  }

  protected charger(): void {
    this.etat.set('chargement');
    this.catalogueService.rechercherPrincipesActifs().subscribe({
      next: (principes) => {
        this.principes.set(principes);
        this.etat.set('pret');
      },
      error: () => this.etat.set('erreur'),
    });
  }

  protected creer(): void {
    this.envoi.set(true);
    this.catalogueService.creerPrincipeActif({ nomDci: this.nomDci().trim() }).subscribe({
      next: (principe) => {
        this.envoi.set(false);
        this.nomDci.set('');
        this.recherche.set('');
        this.messages.succes(`« ${principe.nomDci} » est ajouté.`);
        this.principes.update((liste) => [...liste, principe]);
      },
      error: () => this.envoi.set(false),
    });
  }
}
