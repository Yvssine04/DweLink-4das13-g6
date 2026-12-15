import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Don } from '../../modeles/don.modele';
import { Etat, EtatListe } from '../../partage/etat-liste';
import { ReferentielService } from '../../partage/referentiel.service';
import { Statut } from '../../partage/statut';
import { AuthentificationService } from '../../securite/authentification.service';
import { DonService } from '../../services/don.service';

@Component({
  selector: 'app-mes-dons',
  imports: [DatePipe, RouterLink, EtatListe, Statut],
  template: `
    <div class="titre-page">
      <h1>Mes dons</h1>
      <a routerLink="/dons/nouveau" class="bouton">Proposer un don</a>
    </div>
    <app-etat-liste [etat]="etat()" [vide]="dons().length === 0" messageVide="Vous n'avez encore proposé aucun don." (reessayer)="charger()" />
    <div class="grille">
      @for (d of dons(); track d.id) {
        <article class="carte">
          <h2><a [routerLink]="['/dons', d.id]">{{ referentiel.nomMedicament(d.medicamentId) }}</a></h2>
          <app-statut [valeur]="d.statut" />
          <p>{{ d.quantite }} boîte(s), à {{ referentiel.nomPharmacie(d.pharmacieId) }}</p>
          <p class="discret">Péremption : {{ d.datePeremption | date: 'dd/MM/y' }}</p>
        </article>
      }
    </div>
  `,
})
export class MesDons implements OnInit {
  private readonly donService = inject(DonService);
  private readonly authentification = inject(AuthentificationService);
  protected readonly referentiel = inject(ReferentielService);

  protected readonly etat = signal<Etat>('chargement');
  protected readonly dons = signal<Don[]>([]);

  ngOnInit(): void {
    this.referentiel.chargerMedicaments();
    this.referentiel.chargerPharmacies();
    this.charger();
  }

  protected charger(): void {
    const donateurId = this.authentification.utilisateurId();
    if (donateurId === null) {
      this.etat.set('pret');
      return;
    }
    this.etat.set('chargement');
    this.donService.listerMesDons(donateurId).subscribe({
      next: (dons) => {
        this.dons.set(dons);
        this.etat.set('pret');
      },
      error: () => this.etat.set('erreur'),
    });
  }
}
