import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Don, STATUTS_DON, StatutDon } from '../../modeles/don.modele';
import { Pharmacie } from '../../modeles/pharmacie.modele';
import { ChoixPharmacie } from '../../partage/choix-pharmacie';
import { Etat, EtatListe } from '../../partage/etat-liste';
import { LibellePipe } from '../../partage/libelle.pipe';
import { MessageService } from '../../partage/message.service';
import { ReferentielService } from '../../partage/referentiel.service';
import { ResumePharmacieService } from '../../partage/resume-pharmacie.service';
import { Statut } from '../../partage/statut';
import { plusRecentsDabord } from '../../partage/tri';
import { DonService } from '../../services/don.service';

const PAR_PAGE = 10;

@Component({
  selector: 'app-gestion-dons',
  imports: [DatePipe, FormsModule, RouterLink, ChoixPharmacie, EtatListe, LibellePipe, Statut],
  templateUrl: './gestion-dons.html',
})
export class GestionDons {
  private readonly donService = inject(DonService);
  private readonly resume = inject(ResumePharmacieService);
  private readonly messages = inject(MessageService);
  protected readonly referentiel = inject(ReferentielService);

  protected readonly statuts = STATUTS_DON;
  protected statut: StatutDon | '' = 'EN_ATTENTE';
  protected readonly pharmacie = signal<Pharmacie | null>(null);
  protected readonly etat = signal<Etat>('chargement');
  /** Tous les dons du statut choisi, du plus récent au plus ancien. */
  protected readonly dons = signal<Don[]>([]);
  /** Numéro de la page affichée, à partir de 0. */
  protected readonly page = signal(0);
  protected readonly totalPages = computed(() => Math.ceil(this.dons().length / PAR_PAGE));
  protected readonly affiches = computed(() => this.dons().slice(this.page() * PAR_PAGE, (this.page() + 1) * PAR_PAGE));
  protected readonly envoi = signal(false);

  constructor() {
    this.referentiel.chargerMedicaments();
  }

  protected choisir(pharmacie: Pharmacie): void {
    this.pharmacie.set(pharmacie);
    this.charger();
  }

  protected charger(): void {
    const pharmacie = this.pharmacie();
    if (!pharmacie) return;
    this.etat.set('chargement');
    this.dons.set([]);
    this.page.set(0);
    const statut = this.statut;
    this.donService.listerPourPharmacie(pharmacie.id, statut).subscribe({
      next: (dons) => {
        if (this.pharmacie()?.id !== pharmacie.id || this.statut !== statut) return;
        this.dons.set(plusRecentsDabord(dons));
        this.etat.set('pret');
      },
      error: () => this.etat.set('erreur'),
    });
  }

  protected decider(don: Don, statut: 'ACCEPTE' | 'REFUSE'): void {
    this.envoi.set(true);
    this.donService.decider(don.id, statut).subscribe({
      next: () => {
        this.envoi.set(false);
        this.messages.succes(statut === 'ACCEPTE' ? 'Don accepté.' : 'Don refusé.');
        this.resume.actualiser();
        this.charger();
      },
      error: () => this.envoi.set(false),
    });
  }
}
