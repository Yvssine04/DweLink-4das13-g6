import { Component, inject, signal } from '@angular/core';
import { Pharmacie, StatutPharmacie } from '../../modeles/pharmacie.modele';
import { Etat, EtatListe } from '../../partage/etat-liste';
import { MessageService } from '../../partage/message.service';
import { PharmacieService } from '../../services/pharmacie.service';

@Component({
  selector: 'app-validation-pharmacies',
  imports: [EtatListe],
  templateUrl: './validation-pharmacies.html',
})
export class ValidationPharmacies {
  private readonly pharmacieService = inject(PharmacieService);
  private readonly messages = inject(MessageService);

  protected readonly envoi = signal(false);
  protected readonly etatEnAttente = signal<Etat>('chargement');
  protected readonly enAttente = signal<Pharmacie[]>([]);
  protected readonly etatValidees = signal<Etat>('chargement');
  protected readonly validees = signal<Pharmacie[]>([]);
  /** Aucun endpoint ne liste les pharmacies suspendues : on garde celles de cette visite pour corriger une erreur. */
  protected readonly suspendues = signal<Pharmacie[]>([]);

  constructor() {
    this.chargerEnAttente();
    this.chargerValidees();
  }

  protected chargerEnAttente(): void {
    this.etatEnAttente.set('chargement');
    this.pharmacieService.listerEnAttente().subscribe({
      next: (pharmacies) => {
        this.enAttente.set(pharmacies);
        this.etatEnAttente.set('pret');
      },
      error: () => this.etatEnAttente.set('erreur'),
    });
  }

  protected chargerValidees(): void {
    this.etatValidees.set('chargement');
    this.pharmacieService.rechercher().subscribe({
      next: (pharmacies) => {
        this.validees.set(pharmacies);
        this.etatValidees.set('pret');
      },
      error: () => this.etatValidees.set('erreur'),
    });
  }

  protected valider(pharmacie: Pharmacie): void {
    this.changerStatut(pharmacie, 'VALIDEE', 'Pharmacie validée.');
  }

  /** Le backend n'a pas de statut « refusée » : un refus suspend la pharmacie. */
  protected refuser(pharmacie: Pharmacie): void {
    if (!confirm(`Refuser la pharmacie « ${pharmacie.nom} » ?`)) return;
    this.changerStatut(pharmacie, 'SUSPENDUE', 'Pharmacie refusée.');
  }

  protected suspendre(pharmacie: Pharmacie): void {
    if (!confirm(`Suspendre la pharmacie « ${pharmacie.nom} » ?`)) return;
    this.changerStatut(pharmacie, 'SUSPENDUE', 'Pharmacie suspendue.');
  }

  private changerStatut(pharmacie: Pharmacie, statut: StatutPharmacie, message: string): void {
    this.envoi.set(true);
    this.pharmacieService.changerStatut(pharmacie.id, statut).subscribe({
      next: (modifiee) => {
        this.envoi.set(false);
        this.messages.succes(message);
        this.suspendues.update((liste) => {
          const autres = liste.filter((p) => p.id !== modifiee.id);
          return statut === 'SUSPENDUE' ? [...autres, modifiee] : autres;
        });
        this.chargerEnAttente();
        this.chargerValidees();
      },
      error: () => this.envoi.set(false),
    });
  }
}
