import { DecimalPipe } from '@angular/common';
import { Component, OnInit, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Disponibilite } from '../../modeles/stock.modele';
import { ChoixPosition, POSITION_VIDE, Position, positionComplete } from '../../partage/choix-position';
import { Etat, EtatListe } from '../../partage/etat-liste';
import { ReferentielService } from '../../partage/referentiel.service';
import { StockService } from '../../services/stock.service';

@Component({
  selector: 'app-recherche-disponibilite',
  imports: [DecimalPipe, FormsModule, RouterLink, ChoixPosition, EtatListe],
  templateUrl: './disponibilite.html',
})
export class RechercheDisponibilite implements OnInit {
  private readonly stockService = inject(StockService);
  protected readonly referentiel = inject(ReferentielService);

  /** Médicament présélectionné (paramètre d'URL). */
  readonly medicamentId = input<string>();

  protected readonly complete = positionComplete;
  protected readonly medicament = signal<number | null>(null);
  protected readonly position = signal<Position>(POSITION_VIDE);
  protected readonly etat = signal<Etat | null>(null);
  protected readonly resultats = signal<Disponibilite[]>([]);
  /** Médicament de la dernière recherche : la sélection peut changer ensuite. */
  protected readonly medicamentCherche = signal<number | null>(null);

  ngOnInit(): void {
    this.medicament.set(Number(this.medicamentId()) || null);
    this.referentiel.chargerMedicaments();
  }

  protected rechercher(): void {
    const medicament = this.medicament();
    const p = this.position();
    if (medicament === null || !positionComplete(p)) return;
    this.etat.set('chargement');
    this.resultats.set([]);
    this.medicamentCherche.set(medicament);
    this.stockService.rechercherDisponibilite(medicament, p.lat, p.lng, p.rayonKm).subscribe({
      next: (resultats) => {
        this.resultats.set(resultats);
        this.etat.set('pret');
      },
      error: () => this.etat.set('erreur'),
    });
  }
}
