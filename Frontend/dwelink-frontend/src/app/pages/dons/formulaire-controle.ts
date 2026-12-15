import { Component, OnInit, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ControleDonRequete } from '../../modeles/don.modele';
import { Etat, EtatListe } from '../../partage/etat-liste';
import { MessageService } from '../../partage/message.service';
import { AuthentificationService } from '../../securite/authentification.service';
import { DonService } from '../../services/don.service';

interface ChampsControle {
  donId: number | null;
  emballageIntact: boolean;
  dateValide: boolean;
  accepte: boolean;
  motifRefus: string;
}

@Component({
  selector: 'app-formulaire-controle',
  imports: [FormsModule, RouterLink, EtatListe],
  template: `
    <div class="page-etroite">
      <a routerLink="/pharmacien/controles" class="retour">Contrôles des dons</a>
      <h1>{{ id() ? 'Modifier le contrôle' : 'Nouveau contrôle' }}</h1>
      <app-etat-liste [etat]="etat()" (reessayer)="charger()" />
      @if (etat() === 'pret') {
        <form #f="ngForm" class="carte" (ngSubmit)="enregistrer()">
          <label>Numéro du don
            <input type="number" name="donId" min="1" required [disabled]="!!id()" [(ngModel)]="formulaire().donId">
          </label>
          <label class="case"><input type="checkbox" name="emballage" [(ngModel)]="formulaire().emballageIntact"> Emballage intact</label>
          <label class="case"><input type="checkbox" name="date" [(ngModel)]="formulaire().dateValide"> Date de péremption valide</label>
          <label class="case"><input type="checkbox" name="accepte" [(ngModel)]="formulaire().accepte"> Médicaments acceptés</label>
          @if (!formulaire().accepte) {
            <label>Motif du refus <input name="motif" required [(ngModel)]="formulaire().motifRefus"></label>
          }
          <button class="bouton" [disabled]="f.invalid || envoi()">Enregistrer</button>
        </form>
      }
    </div>
  `,
})
export class FormulaireControle implements OnInit {
  private readonly donService = inject(DonService);
  private readonly authentification = inject(AuthentificationService);
  private readonly messages = inject(MessageService);
  private readonly router = inject(Router);

  readonly id = input<string>();

  protected readonly etat = signal<Etat>('pret');
  protected readonly envoi = signal(false);
  protected readonly formulaire = signal<ChampsControle>({
    donId: null, emballageIntact: true, dateValide: true, accepte: true, motifRefus: '',
  });

  ngOnInit(): void {
    this.charger();
  }

  protected charger(): void {
    const id = this.id();
    if (!id) return;
    this.etat.set('chargement');
    this.donService.trouverControle(Number(id)).subscribe({
      next: (c) => {
        this.formulaire.set({
          donId: c.don.id, emballageIntact: c.emballageIntact, dateValide: c.dateValide,
          accepte: c.accepte, motifRefus: c.motifRefus ?? '',
        });
        this.etat.set('pret');
      },
      error: () => this.etat.set('erreur'),
    });
  }

  protected enregistrer(): void {
    const { donId, motifRefus, ...reste } = this.formulaire();
    const pharmacienId = this.authentification.utilisateurId();
    if (donId === null || pharmacienId === null) return;
    const requete: ControleDonRequete = {
      ...reste, pharmacienId, motifRefus: reste.accepte ? null : motifRefus, don: { id: donId },
    };
    const id = this.id();
    this.envoi.set(true);
    const appel = id ? this.donService.modifierControle(Number(id), requete) : this.donService.creerControle(requete);
    appel.subscribe({
      next: () => {
        this.messages.succes('Contrôle enregistré.');
        void this.router.navigate(['/pharmacien/controles']);
      },
      error: () => this.envoi.set(false),
    });
  }
}
