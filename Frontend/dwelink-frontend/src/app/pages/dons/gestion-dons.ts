import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Don, PageDons, STATUTS_DON, StatutDon } from '../../modeles/don.modele';
import { Pharmacie } from '../../modeles/pharmacie.modele';
import { ChoixPharmacie } from '../../partage/choix-pharmacie';
import { Etat, EtatListe } from '../../partage/etat-liste';
import { LibellePipe } from '../../partage/libelle.pipe';
import { MessageService } from '../../partage/message.service';
import { ReferentielService } from '../../partage/referentiel.service';
import { ResumePharmacieService } from '../../partage/resume-pharmacie.service';
import { Statut } from '../../partage/statut';
import { DonService } from '../../services/don.service';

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
  protected readonly page = signal<PageDons | null>(null);
  protected readonly envoi = signal(false);

  constructor() {
    this.referentiel.chargerMedicaments();
  }

  protected choisir(pharmacie: Pharmacie): void {
    this.pharmacie.set(pharmacie);
    this.charger(0);
  }

  protected charger(numeroPage: number): void {
    const pharmacie = this.pharmacie();
    if (!pharmacie) return;
    this.etat.set('chargement');
    this.page.set(null);
    this.donService.rechercher(pharmacie.id, this.statut, numeroPage).subscribe({
      next: (page) => {
        if (this.pharmacie()?.id !== pharmacie.id) return;
        this.page.set(page);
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
        this.charger(0);
      },
      error: () => this.envoi.set(false),
    });
  }
}
