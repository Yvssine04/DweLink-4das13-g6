import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Pharmacie, StatutPharmacie } from '../../modeles/pharmacie.modele';
import { Etat, EtatListe } from '../../partage/etat-liste';
import { MessageService } from '../../partage/message.service';
import { PharmacieService } from '../../services/pharmacie.service';

/** Toutes les pharmacies, un onglet par statut. */
@Component({
  selector: 'app-validation-pharmacies',
  imports: [RouterLink, EtatListe],
  templateUrl: './validation-pharmacies.html',
})
export class ValidationPharmacies {
  private readonly pharmacieService = inject(PharmacieService);
  private readonly messages = inject(MessageService);

  protected readonly onglets: { statut: StatutPharmacie; titre: string }[] = [
    { statut: 'EN_ATTENTE', titre: 'En attente' },
    { statut: 'VALIDEE', titre: 'Validées' },
    { statut: 'SUSPENDUE', titre: 'Suspendues' },
  ];
  protected readonly statut = signal<StatutPharmacie>('EN_ATTENTE');
  protected readonly etat = signal<Etat>('chargement');
  protected readonly pharmacies = signal<Pharmacie[]>([]);
  protected readonly envoi = signal(false);

  constructor() {
    this.charger();
  }

  protected ouvrir(statut: StatutPharmacie): void {
    this.statut.set(statut);
    this.charger();
  }

  protected charger(): void {
    const statut = this.statut();
    this.etat.set('chargement');
    this.pharmacies.set([]);
    this.pharmacieService.listerPourAdmin(statut).subscribe({
      next: (pharmacies) => {
        // Réponse tardive d'un autre onglet
        if (this.statut() !== statut) return;
        this.pharmacies.set(pharmacies);
        this.etat.set('pret');
      },
      error: () => {
        if (this.statut() === statut) this.etat.set('erreur');
      },
    });
  }

  protected valider(pharmacie: Pharmacie): void {
    this.changerStatut(pharmacie, 'VALIDEE', `« ${pharmacie.nom} » est validée.`);
  }

  /** Le backend n'a pas de statut « refusée » : un refus suspend la pharmacie. */
  protected refuser(pharmacie: Pharmacie): void {
    if (!confirm(`Refuser la pharmacie « ${pharmacie.nom} » ?`)) return;
    this.changerStatut(pharmacie, 'SUSPENDUE', `« ${pharmacie.nom} » est refusée.`);
  }

  protected suspendre(pharmacie: Pharmacie): void {
    if (!confirm(`Suspendre la pharmacie « ${pharmacie.nom} » ?`)) return;
    this.changerStatut(pharmacie, 'SUSPENDUE', `« ${pharmacie.nom} » est suspendue.`);
  }

  private changerStatut(pharmacie: Pharmacie, statut: StatutPharmacie, message: string): void {
    this.envoi.set(true);
    this.pharmacieService.changerStatut(pharmacie.id, statut).subscribe({
      next: () => {
        this.envoi.set(false);
        this.messages.succes(message);
        this.charger();
      },
      error: () => this.envoi.set(false),
    });
  }
}
