import { Component, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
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
  private readonly router = inject(Router);
  protected readonly authentification = inject(AuthentificationService);

  /** Page demandée avant la connexion (paramètre d'URL « retour »). */
  readonly retour = input<string>();

  protected readonly identifiants = { identifiant: '', motDePasse: '' };
  protected readonly connexionEnCours = signal(false);
  protected readonly erreur = signal('');

  protected readonly requete = { email: '', motDePasse: '' };
  protected readonly compte = signal<AuthReponse | null>(null);
  protected readonly envoi = signal(false);

  protected async seConnecter(): Promise<void> {
    this.erreur.set('');
    this.connexionEnCours.set(true);
    try {
      await this.authentification.connecter(this.identifiants.identifiant.trim(), this.identifiants.motDePasse);
    } catch (erreur) {
      this.erreur.set((erreur as Error).message);
      return;
    } finally {
      this.identifiants.motDePasse = '';
      this.connexionEnCours.set(false);
    }
    const retour = this.retour();
    // Uniquement un chemin interne : « //site » ou une URL complète mènerait hors de DweLink
    const retourValide = retour && retour !== '/' && /^\/(?!\/)/.test(retour);
    const arrivee = this.authentification.estAdmin() ? '/admin/tableau-de-bord' : '/';
    const chemin = retourValide ? retour : arrivee;
    await this.router.navigateByUrl(chemin);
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
