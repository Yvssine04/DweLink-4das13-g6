import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { PrincipeActif } from '../../modeles/catalogue.modele';
import { Etat, EtatListe } from '../../partage/etat-liste';
import { MessageService } from '../../partage/message.service';
import { AuthentificationService } from '../../securite/authentification.service';
import { CatalogueService } from '../../services/catalogue.service';

@Component({
  selector: 'app-principes-actifs',
  imports: [FormsModule, EtatListe],
  template: `
    <h1>Principes actifs</h1>

    @if (authentification.estAdmin()) {
      <form class="carte ligne-formulaire" (ngSubmit)="creer()">
        <label>Nouveau principe actif (nom DCI) <input name="nomDci" required [(ngModel)]="nomDci"></label>
        <button class="bouton" [disabled]="!nomDci.trim() || envoi()">Ajouter</button>
      </form>
    }

    <form class="carte ligne-formulaire" (ngSubmit)="rechercher()">
      <label>Nom DCI <input name="q" [(ngModel)]="q" placeholder="Ex : Paracétamol…"></label>
      <button class="bouton bouton-secondaire" type="submit">
        <i class="bi bi-search"></i> Rechercher
      </button>
      <button class="bouton bouton-secondaire" type="button" (click)="q=''; rechercher()">
        <i class="bi bi-x-circle"></i> Réinitialiser
      </button>
    </form>

    <app-etat-liste [etat]="etat()" [vide]="principes().length === 0" messageVide="Aucun principe actif trouvé." (reessayer)="rechercher()" />
    @if (principes().length > 0) {
      <ul class="carte liste">
        @for (p of principes(); track p.id) { <li>{{ p.nomDci }}</li> }
      </ul>
    }
  `,
})
export class PrincipesActifs implements OnInit {
  private readonly catalogueService = inject(CatalogueService);
  private readonly messages = inject(MessageService);
  protected readonly authentification = inject(AuthentificationService);

  protected q = '';
  protected nomDci = '';
  protected readonly envoi = signal(false);
  protected readonly etat = signal<Etat>('chargement');
  protected readonly principes = signal<PrincipeActif[]>([]);

  ngOnInit(): void {
    this.rechercher();
  }

  protected rechercher(): void {
    this.etat.set('chargement');
    this.principes.set([]);
    this.catalogueService.rechercherPrincipesActifs(this.q).subscribe({
      next: (principes) => {
        this.principes.set(principes);
        this.etat.set('pret');
      },
      error: () => this.etat.set('erreur'),
    });
  }

  protected creer(): void {
    this.envoi.set(true);
    this.catalogueService.creerPrincipeActif({ nomDci: this.nomDci.trim() }).subscribe({
      next: () => {
        this.envoi.set(false);
        this.nomDci = '';
        this.messages.succes('Principe actif ajouté.');
        this.rechercher();
      },
      error: () => this.envoi.set(false),
    });
  }
}
