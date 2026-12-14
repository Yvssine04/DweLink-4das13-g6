import { Component, OnInit, inject, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Pharmacie } from '../modeles/pharmacie.modele';
import { PharmacieService } from '../services/pharmacie.service';
import { PharmacieCouranteService } from './pharmacie-courante.service';
import { Statut } from './statut';

/** Bandeau de l'espace pharmacien : choisit la pharmacie courante et la transmet à la page. */
@Component({
  selector: 'app-choix-pharmacie',
  imports: [FormsModule, Statut],
  template: `
    <section class="carte choix-pharmacie">
      @if (pharmacie(); as p) {
        <div>
          <strong>{{ p.nom }}</strong> <app-statut [valeur]="p.statut" />
          <div class="discret">Pharmacie n° {{ p.id }}, {{ p.ville }}</div>
        </div>
        <button type="button" class="bouton bouton-secondaire" (click)="changer()">Changer de pharmacie</button>
      } @else {
        <form (ngSubmit)="valider()" class="ligne-formulaire">
          <label>Numéro de votre pharmacie
            <input type="number" name="id" min="1" required [(ngModel)]="saisie">
          </label>
          <button class="bouton" [disabled]="!saisie || chargement()">Utiliser cette pharmacie</button>
        </form>
        <p class="aide">Ce numéro s'affiche à la création de la pharmacie et sur sa fiche.</p>
      }
    </section>
  `,
})
export class ChoixPharmacie implements OnInit {
  private readonly pharmacieService = inject(PharmacieService);
  private readonly courante = inject(PharmacieCouranteService);

  readonly choisie = output<Pharmacie | null>();

  protected readonly pharmacie = signal<Pharmacie | null>(null);
  protected readonly chargement = signal(false);
  protected saisie: number | null = this.courante.lire();

  ngOnInit(): void {
    this.valider();
  }

  protected valider(): void {
    if (!this.saisie) return;
    this.chargement.set(true);
    this.pharmacieService.trouver(this.saisie).subscribe({
      next: (pharmacie) => {
        this.chargement.set(false);
        this.courante.choisir(pharmacie.id);
        this.pharmacie.set(pharmacie);
        this.choisie.emit(pharmacie);
      },
      error: () => this.chargement.set(false),
    });
  }

  protected changer(): void {
    this.pharmacie.set(null);
    this.choisie.emit(null);
  }
}
