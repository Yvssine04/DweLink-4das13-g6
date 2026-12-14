import { Component, OnInit, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { RemiseSolidaireRequete } from '../../modeles/don.modele';
import { aujourdhui } from '../../partage/dates';
import { Etat, EtatListe } from '../../partage/etat-liste';
import { MessageService } from '../../partage/message.service';
import { AuthentificationService } from '../../securite/authentification.service';
import { DonService } from '../../services/don.service';

interface ChampsRemise {
  donId: number | null;
  beneficiaireRef: string;
  quantite: number | null;
  dateRemise: string;
}

@Component({
  selector: 'app-formulaire-remise',
  imports: [FormsModule, RouterLink, EtatListe],
  template: `
    <div class="page-etroite">
      <a routerLink="/pharmacien/remises" class="retour">Remises solidaires</a>
      <h1>{{ id() ? 'Modifier la remise' : 'Nouvelle remise' }}</h1>
      <app-etat-liste [etat]="etat()" (reessayer)="charger()" />
      @if (etat() === 'pret') {
        <form #f="ngForm" class="carte" (ngSubmit)="enregistrer()">
          <label>Numéro du don
            <input type="number" name="donId" min="1" required [disabled]="!!id()" [(ngModel)]="formulaire().donId">
          </label>
          <label>Référence du bénéficiaire
            <input name="beneficiaire" required aria-describedby="aide-beneficiaire" [(ngModel)]="formulaire().beneficiaireRef">
            <small id="aide-beneficiaire">Une référence anonyme, pas un nom</small>
          </label>
          <label>Nombre de boîtes <input type="number" name="quantite" step="1" min="1" required [(ngModel)]="formulaire().quantite"></label>
          <label>Date de la remise
            <input type="date" name="dateRemise" required [max]="aujourdhui" [(ngModel)]="formulaire().dateRemise">
          </label>
          <button class="bouton" [disabled]="f.invalid || envoi()">Enregistrer</button>
        </form>
      }
    </div>
  `,
})
export class FormulaireRemise implements OnInit {
  private readonly donService = inject(DonService);
  private readonly authentification = inject(AuthentificationService);
  private readonly messages = inject(MessageService);
  private readonly router = inject(Router);

  readonly id = input<string>();

  protected readonly aujourdhui = aujourdhui();
  protected readonly etat = signal<Etat>('pret');
  protected readonly envoi = signal(false);
  protected readonly formulaire = signal<ChampsRemise>({
    donId: null, beneficiaireRef: '', quantite: 1, dateRemise: this.aujourdhui,
  });

  ngOnInit(): void {
    this.charger();
  }

  protected charger(): void {
    const id = this.id();
    if (!id) return;
    this.etat.set('chargement');
    this.donService.trouverRemise(Number(id)).subscribe({
      next: (r) => {
        this.formulaire.set({
          donId: r.don.id, beneficiaireRef: r.beneficiaireRef, quantite: r.quantite, dateRemise: r.dateRemise,
        });
        this.etat.set('pret');
      },
      error: () => this.etat.set('erreur'),
    });
  }

  protected enregistrer(): void {
    const { donId, beneficiaireRef, quantite, dateRemise } = this.formulaire();
    const pharmacienId = this.authentification.utilisateurId();
    if (donId === null || quantite === null || pharmacienId === null) return;
    const requete: RemiseSolidaireRequete = {
      pharmacienId, beneficiaireRef, quantite, dateRemise, don: { id: donId },
    };
    const id = this.id();
    this.envoi.set(true);
    const appel = id ? this.donService.modifierRemise(Number(id), requete) : this.donService.creerRemise(requete);
    appel.subscribe({
      next: () => {
        this.messages.succes('Remise enregistrée.');
        void this.router.navigate(['/pharmacien/remises']);
      },
      error: () => this.envoi.set(false),
    });
  }
}
