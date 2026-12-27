import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { RemiseSolidaire } from '../../modeles/don.modele';
import { Etat, EtatListe } from '../../partage/etat-liste';
import { MessageService } from '../../partage/message.service';
import { plusRecentsDabord } from '../../partage/tri';
import { DonService } from '../../services/don.service';

@Component({
  selector: 'app-liste-remises',
  imports: [DatePipe, RouterLink, EtatListe],
  template: `
    <div class="titre-page">
      <h1>Remises solidaires</h1>
      <a routerLink="/pharmacien/remises/nouvelle" class="bouton">Nouvelle remise</a>
    </div>
    <app-etat-liste [etat]="etat()" [vide]="remises().length === 0" messageVide="Aucune remise." (reessayer)="charger()" />
    @if (remises().length > 0) {
      <div class="carte tableau">
        <table>
          <thead><tr><th>Don</th><th>Bénéficiaire</th><th class="nombre">Boîtes</th><th>Date</th><th>Actions</th></tr></thead>
          <tbody>
            @for (r of remises(); track r.id) {
              <tr>
                <td><a [routerLink]="['/dons', r.don.id]">N° {{ r.don.id }}</a></td>
                <td>{{ r.beneficiaireRef }}</td>
                <td class="nombre">{{ r.quantite }}</td>
                <td>{{ r.dateRemise | date: 'dd/MM/y' }}</td>
                <td class="actions">
                  <a class="bouton bouton-petit bouton-secondaire" [routerLink]="['/pharmacien/remises', r.id, 'modifier']">Modifier</a>
                  <button type="button" class="bouton bouton-petit bouton-danger" (click)="supprimer(r)">Supprimer</button>
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    }
  `,
})
export class ListeRemises implements OnInit {
  private readonly donService = inject(DonService);
  private readonly messages = inject(MessageService);

  protected readonly etat = signal<Etat>('chargement');
  protected readonly remises = signal<RemiseSolidaire[]>([]);

  ngOnInit(): void {
    this.charger();
  }

  protected charger(): void {
    this.etat.set('chargement');
    this.remises.set([]);
    this.donService.listerRemises().subscribe({
      next: (remises) => {
        this.remises.set(plusRecentsDabord(remises));
        this.etat.set('pret');
      },
      error: () => this.etat.set('erreur'),
    });
  }

  protected supprimer(remise: RemiseSolidaire): void {
    if (!confirm(`Supprimer cette remise de ${remise.quantite} boîte(s) ?`)) return;
    this.donService.supprimerRemise(remise.id).subscribe({
      next: () => {
        this.messages.succes('Remise supprimée.');
        this.charger();
      },
      error: () => {},
    });
  }
}
