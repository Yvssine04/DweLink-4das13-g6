import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Utilisateur } from '../../modeles/utilisateur.modele';
import { LibellePipe } from '../../partage/libelle.pipe';
import { MessageService } from '../../partage/message.service';
import { apparenceNotification } from '../../partage/notification-apparence';
import { Personnage, Tenue } from '../../partage/personnage';
import { NotificationService } from '../../services/notification.service';
import { UtilisateurService } from '../../services/utilisateur.service';

interface FormulaireNotification {
  destinataireId: number | null;
  type: string;
  titre: string;
  message: string;
}

const VIDE: FormulaireNotification = { destinataireId: null, type: 'INFORMATION', titre: '', message: '' };
const DELAI_RECHERCHE_MS = 350;
const DUREE_ENVOL_MS = 1200;

@Component({
  selector: 'app-creation-notification',
  imports: [FormsModule, LibellePipe, Personnage],
  templateUrl: './creation-notification.html',
})
export class CreationNotification {
  private readonly notificationService = inject(NotificationService);
  private readonly utilisateurService = inject(UtilisateurService);
  private readonly messages = inject(MessageService);

  protected readonly types = [
    { valeur: 'INFORMATION', icone: 'bi-info-circle' },
    { valeur: 'GARDE', icone: 'bi-moon-stars' },
    { valeur: 'PHARMACIE', icone: 'bi-shop' },
    { valeur: 'STOCK', icone: 'bi-box-seam' },
    { valeur: 'DON', icone: 'bi-heart' },
  ];
  protected readonly formulaire = signal<FormulaireNotification>({ ...VIDE });
  protected readonly envoi = signal(false);
  /** Vrai pendant l'animation qui suit un envoi réussi. */
  protected readonly envolee = signal(false);
  protected readonly destinataire = signal<Utilisateur | null>(null);
  protected readonly inconnu = signal(false);
  protected readonly apparence = computed(() => {
    const { type, titre, message } = this.formulaire();
    return apparenceNotification({ id: '', destinataireId: 0, type, titre, message, lue: false, statutEnvoi: 'ENVOYEE', dateCreation: '' });
  });

  private minuterie?: ReturnType<typeof setTimeout>;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.minuterie));
  }

  protected changer(champs: Partial<FormulaireNotification>): void {
    this.formulaire.update((f) => ({ ...f, ...champs }));
  }

  /** Cherche le nom du destinataire peu après la dernière frappe. */
  protected changerDestinataire(id: number | null): void {
    this.changer({ destinataireId: id });
    this.destinataire.set(null);
    this.inconnu.set(false);
    clearTimeout(this.minuterie);
    if (!id || id < 1) return;
    this.minuterie = setTimeout(() => {
      const encoreDemande = () => this.formulaire().destinataireId === id;
      this.utilisateurService.trouver(id, true).subscribe({
        next: (utilisateur) => encoreDemande() && this.destinataire.set(utilisateur),
        // Service arrêté : on n'affirme pas que l'utilisateur n'existe pas
        error: (erreur) => encoreDemande() && this.inconnu.set(erreur.status === 404),
      });
    }, DELAI_RECHERCHE_MS);
  }

  protected tenue({ role }: Utilisateur): Tenue {
    return role.toLowerCase() as Tenue;
  }

  protected envoyer(): void {
    const { destinataireId, ...reste } = this.formulaire();
    if (destinataireId === null) return;
    this.envoi.set(true);
    this.notificationService.creer({ destinataireId, ...reste }).subscribe({
      next: () => {
        this.envoi.set(false);
        this.envolee.set(true);
        setTimeout(() => this.envolee.set(false), DUREE_ENVOL_MS);
        this.formulaire.set({ ...VIDE });
        this.destinataire.set(null);
        this.messages.succes('Notification envoyée.');
        this.notificationService.actualiserNonLues();
      },
      error: () => this.envoi.set(false),
    });
  }
}
