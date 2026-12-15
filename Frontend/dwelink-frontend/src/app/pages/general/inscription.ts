import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthReponse, RoleUtilisateur } from '../../modeles/utilisateur.modele';
import { Statut } from '../../partage/statut';
import { UtilisateurService } from '../../services/utilisateur.service';

@Component({
  selector: 'app-inscription',
  imports: [FormsModule, Statut],
  templateUrl: './inscription.html',
})
export class Inscription {
  private readonly utilisateurService = inject(UtilisateurService);

  protected readonly formulaire = {
    prenom: '',
    nom: '',
    email: '',
    motDePasse: '',
    telephone: '',
    role: 'PATIENT' as RoleUtilisateur,
  };
  protected readonly compte = signal<AuthReponse | null>(null);
  protected readonly envoi = signal(false);

  protected inscrire(): void {
    this.envoi.set(true);
    this.utilisateurService.inscrire({ ...this.formulaire, telephone: this.formulaire.telephone || null }).subscribe({
      next: (compte) => {
        this.envoi.set(false);
        this.compte.set(compte);
      },
      error: () => this.envoi.set(false),
    });
  }
}
