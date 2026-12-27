import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DemandePharmacien, StatutDemande } from '../../modeles/utilisateur.modele';
import { Etat, EtatListe } from '../../partage/etat-liste';
import { MessageService } from '../../partage/message.service';
import { UtilisateurService } from '../../services/utilisateur.service';

@Component({
  selector: 'app-demandes-pharmacien',
  imports: [DatePipe, EtatListe, FormsModule],
  templateUrl: './demandes-pharmacien.html',
})
export class DemandesPharmacien {
  private readonly utilisateurService = inject(UtilisateurService);
  private readonly messages = inject(MessageService);

  protected readonly onglets: { statut: StatutDemande; titre: string; icone: string; couleur: string }[] = [
    { statut: 'DEPOSEE', titre: 'Déposées', icone: 'bi-hourglass-split', couleur: 'tuile-orange' },
    { statut: 'APPROUVEE', titre: 'Approuvées', icone: 'bi-check2-circle', couleur: 'tuile-verte' },
    { statut: 'REFUSEE', titre: 'Refusées', icone: 'bi-x-circle', couleur: 'tuile-rose' },
  ];

  protected readonly statut = signal<StatutDemande>('DEPOSEE');
  protected readonly etat = signal<Etat>('chargement');
  protected readonly envoi = signal(false);
  protected readonly demandes = signal<DemandePharmacien[]>([]);
  protected readonly commentaires = signal<Record<number, string>>({});

  protected readonly nombres = computed(() => {
    const counts: Record<StatutDemande, number> = { DEPOSEE: 0, APPROUVEE: 0, REFUSEE: 0 };
    for (const d of this.demandes()) counts[d.statut]++;
    return counts;
  });

  protected readonly affichees = computed(() =>
    this.demandes().filter((d) => d.statut === this.statut()),
  );

  constructor() {
    this.charger();
  }

  protected charger(): void {
    this.etat.set('chargement');
    this.utilisateurService.listerDemandesPharmacien().subscribe({
      next: (liste) => {
        this.demandes.set(liste);
        this.etat.set('pret');
      },
      error: () => this.etat.set('erreur'),
    });
  }

  protected commentairePour(id: number): string {
    return this.commentaires()[id] ?? '';
  }

  protected definirCommentaire(id: number, valeur: string): void {
    this.commentaires.update((c) => ({ ...c, [id]: valeur }));
  }

  protected decider(demande: DemandePharmacien, decision: 'APPROUVEE' | 'REFUSEE'): void {
    this.envoi.set(true);
    const commentaire = this.commentairePour(demande.id).trim();
    this.utilisateurService
      .deciderDemande(demande.id, { decision, commentaire: commentaire || undefined })
      .subscribe({
        next: (maj) => {
          this.envoi.set(false);
          this.demandes.update((liste) => liste.map((d) => (d.id === demande.id ? maj : d)));
          this.messages.succes(
            decision === 'APPROUVEE'
              ? `Demande #${demande.id} approuvée.`
              : `Demande #${demande.id} refusée.`,
          );
        },
        error: () => this.envoi.set(false),
      });
  }
}
