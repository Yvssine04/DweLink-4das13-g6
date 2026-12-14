import { Component, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthReponse } from '../../modeles/utilisateur.modele';
import { LibellePipe } from '../../partage/libelle.pipe';
import { Statut } from '../../partage/statut';
import { AuthentificationService } from '../../securite/authentification.service';
import { UtilisateurService } from '../../services/utilisateur.service';

@Component({
  selector: 'app-connexion',
  imports: [FormsModule, RouterLink, LibellePipe, Statut],
  templateUrl: './connexion.html',
})
export class Connexion {
  private readonly utilisateurService = inject(UtilisateurService);
  protected readonly authentification = inject(AuthentificationService);

  /** Page demandée avant la connexion (paramètre d'URL « retour »). */
  readonly retour = input<string>();

  protected readonly requete = { email: '', motDePasse: '' };
  protected readonly compte = signal<AuthReponse | null>(null);
  protected readonly envoi = signal(false);

  protected seConnecter(): void {
    const retour = this.retour();
    // Uniquement un chemin interne : « //site » ou une URL complète mènerait hors de DweLink
    const chemin = retour && /^\/(?!\/)/.test(retour) ? retour : '/';
    void this.authentification.seConnecter(chemin);
  }

  protected verifierCompte(): void {
    this.envoi.set(true);
    this.compte.set(null);
    this.utilisateurService.verifierCompte(this.requete).subscribe({
      next: (compte) => {
        this.envoi.set(false);
        this.requete.motDePasse = '';
        this.compte.set(compte);
      },
      error: () => this.envoi.set(false),
    });
  }
}
