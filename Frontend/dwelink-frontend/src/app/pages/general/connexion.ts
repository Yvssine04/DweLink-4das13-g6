import { Component, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthentificationService } from '../../securite/authentification.service';

@Component({
  selector: 'app-connexion',
  imports: [FormsModule, RouterLink],
  templateUrl: './connexion.html',
})
export class Connexion {
  private readonly router = inject(Router);
  protected readonly authentification = inject(AuthentificationService);

  /** Page demandée avant la connexion (paramètre d'URL « retour »). */
  readonly retour = input<string>();

  protected readonly identifiants = { identifiant: '', motDePasse: '' };
  protected readonly connexionEnCours = signal(false);
  protected readonly erreur = signal('');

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
}
