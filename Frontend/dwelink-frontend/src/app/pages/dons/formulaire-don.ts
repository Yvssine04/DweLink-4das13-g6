import { Component, OnInit, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Don, DonRequete } from '../../modeles/don.modele';
import { aujourdhui } from '../../partage/dates';
import { Etat, EtatListe } from '../../partage/etat-liste';
import { MessageService } from '../../partage/message.service';
import { ReferentielService } from '../../partage/referentiel.service';
import { AuthentificationService } from '../../securite/authentification.service';
import { DonService } from '../../services/don.service';

interface ChampsDon {
  pharmacieId: number | null;
  medicamentId: number | null;
  quantite: number | null;
  datePeremption: string;
}

/** Proposition (sans identifiant dans l'URL) ou modification d'un don en attente. */
@Component({
  selector: 'app-formulaire-don',
  imports: [FormsModule, RouterLink, EtatListe],
  templateUrl: './formulaire-don.html',
})
export class FormulaireDon implements OnInit {
  private readonly donService = inject(DonService);
  private readonly authentification = inject(AuthentificationService);
  private readonly messages = inject(MessageService);
  private readonly router = inject(Router);
  protected readonly referentiel = inject(ReferentielService);

  readonly id = input<string>();
  /** Pharmacie présélectionnée (paramètre d'URL). */
  readonly pharmacieId = input<string>();

  protected readonly aujourdhui = aujourdhui();
  protected readonly etat = signal<Etat>('pret');
  protected readonly envoi = signal(false);
  protected readonly formulaire = signal<ChampsDon>({
    pharmacieId: null, medicamentId: null, quantite: null, datePeremption: '',
  });
  private don: Don | null = null;

  ngOnInit(): void {
    this.referentiel.chargerMedicaments();
    this.referentiel.chargerPharmacies();
    this.formulaire.update((f) => ({ ...f, pharmacieId: Number(this.pharmacieId()) || null }));
    this.charger();
  }

  protected charger(): void {
    const id = this.id();
    if (!id) return;
    this.etat.set('chargement');
    this.donService.trouver(Number(id)).subscribe({
      next: (don) => {
        this.don = don;
        const { pharmacieId, medicamentId, quantite, datePeremption } = don;
        this.formulaire.set({ pharmacieId, medicamentId, quantite, datePeremption });
        this.etat.set('pret');
      },
      error: () => this.etat.set('erreur'),
    });
  }

  protected enregistrer(): void {
    const { pharmacieId, medicamentId, quantite, datePeremption } = this.formulaire();
    const donateurId = this.authentification.utilisateurId();
    if (pharmacieId === null || medicamentId === null || quantite === null) return;
    if (donateurId === null) {
      this.messages.erreur("Votre accès n'est associé à aucun numéro d'utilisateur DweLink.");
      return;
    }
    const champs = { pharmacieId, medicamentId, quantite, datePeremption };
    // En modification, on repart du don complet pour ne pas perdre son contrôle ni ses remises
    const requete: DonRequete = this.don
      ? { ...this.don, ...champs }
      : { ...champs, donateurId, statut: 'EN_ATTENTE' };
    this.envoi.set(true);
    const appel = this.don ? this.donService.modifier(this.don.id, requete) : this.donService.creer(requete);
    appel.subscribe({
      next: (don) => {
        this.messages.succes(this.don ? 'Don modifié.' : 'Don proposé à la pharmacie.');
        void this.router.navigate(['/dons', don.id]);
      },
      error: () => this.envoi.set(false),
    });
  }
}
