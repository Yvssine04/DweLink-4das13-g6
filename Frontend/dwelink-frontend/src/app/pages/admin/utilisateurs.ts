import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { StatutCompte, Utilisateur } from '../../modeles/utilisateur.modele';
import { Etat, EtatListe } from '../../partage/etat-liste';
import { MessageService } from '../../partage/message.service';
import { simplifier } from '../../partage/simplifier';
import { Statut } from '../../partage/statut';
import { plusRecentsDabord } from '../../partage/tri';
import { AuthentificationService } from '../../securite/authentification.service';
import { UtilisateurService } from '../../services/utilisateur.service';

@Component({
  selector: 'app-utilisateurs-admin',
  imports: [RouterLink, EtatListe, Statut],
  templateUrl: './utilisateurs.html',
})
export class UtilisateursAdmin {
  private readonly utilisateurService = inject(UtilisateurService);
  private readonly messages = inject(MessageService);
  protected readonly authentification = inject(AuthentificationService);

  protected readonly etat = signal<Etat>('chargement');
  protected readonly envoi = signal(false);
  protected readonly recherche = signal('');
  protected readonly utilisateurs = signal<Utilisateur[]>([]);
  protected readonly confirmation = signal<{ id: number; statut: StatutCompte } | null>(null);

  protected readonly affiches = computed(() => {
    const q = simplifier(this.recherche());
    return this.utilisateurs().filter((u) =>
      simplifier(`${u.prenom} ${u.nom} ${u.email} ${u.role}`).includes(q),
    );
  });

  constructor() {
    this.charger();
  }

  protected charger(): void {
    this.etat.set('chargement');
    this.utilisateurService.listerUtilisateurs().subscribe({
      next: (liste) => {
        this.utilisateurs.set(plusRecentsDabord(liste));
        this.etat.set('pret');
      },
      error: () => this.etat.set('erreur'),
    });
  }

  protected demanderConfirmation(id: number, statut: StatutCompte): void {
    this.confirmation.set({ id, statut });
  }

  protected confirmerChangement(utilisateur: Utilisateur): void {
    const conf = this.confirmation();
    if (!conf || conf.id !== utilisateur.id) return;
    this.envoi.set(true);
    this.utilisateurService.changerStatut(utilisateur.id, conf.statut).subscribe({
      next: (maj) => {
        this.envoi.set(false);
        this.confirmation.set(null);
        this.utilisateurs.update((liste) =>
          liste.map((u) => (u.id === utilisateur.id ? { ...u, statut: maj.statut } : u)),
        );
        this.messages.succes(`Statut de ${utilisateur.prenom} ${utilisateur.nom} mis à jour.`);
      },
      error: () => this.envoi.set(false),
    });
  }
}
