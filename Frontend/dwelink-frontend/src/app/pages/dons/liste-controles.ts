import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ControleDon } from '../../modeles/don.modele';
import { Etat, EtatListe } from '../../partage/etat-liste';
import { MessageService } from '../../partage/message.service';
import { Statut } from '../../partage/statut';
import { plusRecentsDabord } from '../../partage/tri';
import { DonService } from '../../services/don.service';

@Component({
  selector: 'app-liste-controles',
  imports: [RouterLink, EtatListe, Statut],
  template: `
    <div class="titre-page">
      <h1>Contrôles des dons</h1>
      <a routerLink="/pharmacien/controles/nouveau" class="bouton">Nouveau contrôle</a>
    </div>
    <app-etat-liste [etat]="etat()" [vide]="controles().length === 0" messageVide="Aucun contrôle." (reessayer)="charger()" />
    @if (controles().length > 0) {
      <div class="carte tableau">
        <table>
          <thead><tr><th>Don</th><th>Emballage intact</th><th>Date valide</th><th>Résultat</th><th>Motif du refus</th><th>Actions</th></tr></thead>
          <tbody>
            @for (c of controles(); track c.id) {
              <tr>
                <td><a [routerLink]="['/dons', c.don.id]">N° {{ c.don.id }}</a></td>
                <td>{{ c.emballageIntact ? 'Oui' : 'Non' }}</td>
                <td>{{ c.dateValide ? 'Oui' : 'Non' }}</td>
                <td><app-statut [valeur]="c.accepte ? 'ACCEPTE' : 'REFUSE'" /></td>
                <td>{{ c.motifRefus }}</td>
                <td class="actions">
                  <a class="bouton bouton-petit bouton-secondaire" [routerLink]="['/pharmacien/controles', c.id, 'modifier']">Modifier</a>
                  <button type="button" class="bouton bouton-petit bouton-danger" (click)="supprimer(c)">Supprimer</button>
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    }
  `,
})
export class ListeControles implements OnInit {
  private readonly donService = inject(DonService);
  private readonly messages = inject(MessageService);

  protected readonly etat = signal<Etat>('chargement');
  protected readonly controles = signal<ControleDon[]>([]);

  ngOnInit(): void {
    this.charger();
  }

  protected charger(): void {
    this.etat.set('chargement');
    this.controles.set([]);
    this.donService.listerControles().subscribe({
      next: (controles) => {
        this.controles.set(plusRecentsDabord(controles));
        this.etat.set('pret');
      },
      error: () => this.etat.set('erreur'),
    });
  }

  protected supprimer(controle: ControleDon): void {
    if (!confirm(`Supprimer le contrôle du don n° ${controle.don.id} ?`)) return;
    this.donService.supprimerControle(controle.id).subscribe({
      next: () => {
        this.messages.succes('Contrôle supprimé.');
        this.charger();
      },
      error: () => {},
    });
  }
}
