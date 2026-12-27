import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, input, numberAttribute, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Observable } from 'rxjs';
import { Don } from '../../modeles/don.modele';
import { aujourdhui } from '../../partage/dates';
import { Etat, EtatListe } from '../../partage/etat-liste';
import { MessageService } from '../../partage/message.service';
import { ReferentielService } from '../../partage/referentiel.service';
import { Statut } from '../../partage/statut';
import { AuthentificationService } from '../../securite/authentification.service';
import { DonService } from '../../services/don.service';
import { UtilisateurService } from '../../services/utilisateur.service';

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

/** Fiche d'un don : le donateur l'annule, le pharmacien décide, contrôle et remet. */
@Component({
  selector: 'app-detail-don',
  imports: [DatePipe, FormsModule, RouterLink, EtatListe, Statut],
  templateUrl: './detail-don.html',
})
export class DetailDon implements OnInit {
  private readonly donService = inject(DonService);
  private readonly utilisateurService = inject(UtilisateurService);
  private readonly messages = inject(MessageService);
  protected readonly authentification = inject(AuthentificationService);
  protected readonly referentiel = inject(ReferentielService);

  readonly id = input.required({ transform: numberAttribute });

  protected readonly aujourdhui = aujourdhui();
  protected readonly etat = signal<Etat>('chargement');
  protected readonly don = signal<Don | null>(null);
  protected readonly envoi = signal(false);
  protected readonly nomDonateur = signal<string | null>(null);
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
        this.nomDonateur.set(null);
        this.utilisateurService.trouver(don.donateurId, true).subscribe({
          next: (u) => this.nomDonateur.set(`${u.prenom} ${u.nom}`.trim() || null),
          error: () => this.nomDonateur.set(null),
        });
        this.etat.set('pret');
      },
      error: () => this.etat.set('erreur'),
    });
  }

  protected annuler(): void {
    if (!confirm('Annuler ce don ?')) return;
    this.executer(this.donService.annuler(this.id()), 'Don annulé.');
  }

  protected decider(statut: 'ACCEPTE' | 'REFUSE'): void {
    this.executer(this.donService.decider(this.id(), statut), statut === 'ACCEPTE' ? 'Don accepté.' : 'Don refusé.');
  }


  protected marquerRecu(): void {
    this.executer(this.donService.marquerRecu(this.id()), 'Don marqué comme reçu.');
  }

  protected controler(): void {
    const { motifRefus, ...reste } = this.controle();
    this.executer(
      this.donService.ajouterControleAuDon(this.id(), {
        ...reste, motifRefus: reste.accepte ? null : motifRefus,
      }),
      'Contrôle enregistré.',
    );
  }

  protected remettre(): void {
    const { quantite, beneficiaireRef, dateRemise } = this.remise();
    if (quantite === null) return;
    this.executer(
      this.donService.ajouterRemiseAuDon(this.id(), { quantite, beneficiaireRef, dateRemise }),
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
