import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, input, numberAttribute, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Observable } from 'rxjs';
import { Don } from '../../modeles/don.modele';
import { aujourdhui } from '../../partage/dates';
import { Etat, EtatListe } from '../../partage/etat-liste';
import { MessageService } from '../../partage/message.service';
import { ReferentielService } from '../../partage/referentiel.service';
import { Statut } from '../../partage/statut';
import { AuthentificationService } from '../../securite/authentification.service';
import { DonService } from '../../services/don.service';

interface FormulaireControleDon {
  emballageIntact: boolean;
  dateValide: boolean;
  accepte: boolean;
  motifRefus: string;
}

interface FormulaireRemiseDon {
  beneficiaireRef: string;
  quantite: number | null;
  dateRemise: string;
}

/** Fiche d'un don : le donateur le modifie ou l'annule, le pharmacien décide, contrôle et remet. */
@Component({
  selector: 'app-detail-don',
  imports: [DatePipe, FormsModule, RouterLink, EtatListe, Statut],
  templateUrl: './detail-don.html',
})
export class DetailDon implements OnInit {
  private readonly donService = inject(DonService);
  private readonly messages = inject(MessageService);
  private readonly router = inject(Router);
  protected readonly authentification = inject(AuthentificationService);
  protected readonly referentiel = inject(ReferentielService);

  readonly id = input.required({ transform: numberAttribute });

  protected readonly aujourdhui = aujourdhui();
  protected readonly etat = signal<Etat>('chargement');
  protected readonly don = signal<Don | null>(null);
  protected readonly envoi = signal(false);
  protected readonly estDonateur = computed(() => this.don()?.donateurId === this.authentification.utilisateurId());
  protected readonly resteARemettre = computed(() => {
    const don = this.don();
    if (!don) return 0;
    return don.quantite - (don.remisesSolidaires ?? []).reduce((somme, r) => somme + r.quantite, 0);
  });

  protected readonly controle = signal<FormulaireControleDon>({
    emballageIntact: true, dateValide: true, accepte: true, motifRefus: '',
  });
  protected readonly remise = signal<FormulaireRemiseDon>({
    beneficiaireRef: '', quantite: 1, dateRemise: this.aujourdhui,
  });

  ngOnInit(): void {
    this.referentiel.chargerMedicaments();
    this.referentiel.chargerPharmacies();
    this.charger();
  }

  protected charger(): void {
    if (!this.don()) this.etat.set('chargement');
    this.donService.trouver(this.id()).subscribe({
      next: (don) => {
        this.don.set(don);
        this.etat.set('pret');
      },
      error: () => this.etat.set('erreur'),
    });
  }

  protected annuler(): void {
    if (!confirm('Annuler ce don ?')) return;
    this.executer(this.donService.annuler(this.id()), 'Don annulé.');
  }

  protected supprimer(): void {
    if (!confirm('Supprimer définitivement ce don ?')) return;
    this.donService.supprimer(this.id()).subscribe({
      next: () => {
        this.messages.succes('Don supprimé.');
        void this.router.navigate(['/dons']);
      },
      error: () => {},
    });
  }

  protected decider(statut: 'ACCEPTE' | 'REFUSE'): void {
    this.executer(this.donService.decider(this.id(), statut), statut === 'ACCEPTE' ? 'Don accepté.' : 'Don refusé.');
  }

  protected marquerRecu(don: Don): void {
    this.executer(this.donService.modifier(don.id, { ...don, statut: 'RECU' }), 'Don marqué comme reçu.');
  }

  protected controler(): void {
    const pharmacienId = this.authentification.utilisateurId();
    if (pharmacienId === null) return;
    const { motifRefus, ...reste } = this.controle();
    this.executer(
      this.donService.ajouterControleAuDon(this.id(), {
        ...reste, pharmacienId, motifRefus: reste.accepte ? null : motifRefus,
      }),
      'Contrôle enregistré.',
    );
  }

  protected remettre(): void {
    const pharmacienId = this.authentification.utilisateurId();
    const { quantite, beneficiaireRef, dateRemise } = this.remise();
    if (pharmacienId === null || quantite === null) return;
    this.executer(
      this.donService.ajouterRemiseAuDon(this.id(), { pharmacienId, quantite, beneficiaireRef, dateRemise }),
      'Remise enregistrée.',
    );
  }

  private executer(appel: Observable<unknown>, texte: string): void {
    this.envoi.set(true);
    appel.subscribe({
      next: () => {
        this.envoi.set(false);
        this.messages.succes(texte);
        this.charger();
      },
      error: () => this.envoi.set(false),
    });
  }
}
