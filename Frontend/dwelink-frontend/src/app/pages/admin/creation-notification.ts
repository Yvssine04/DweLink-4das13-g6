import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MessageService } from '../../partage/message.service';
import { NotificationService } from '../../services/notification.service';

interface FormulaireNotification {
  destinataireId: number | null;
  type: string;
  titre: string;
  message: string;
}

const VIDE: FormulaireNotification = { destinataireId: null, type: 'INFORMATION', titre: '', message: '' };

@Component({
  selector: 'app-creation-notification',
  imports: [FormsModule],
  template: `
    <div class="page-etroite">
      <h1>Envoyer une notification</h1>
      <form #f="ngForm" class="carte" (ngSubmit)="envoyer()">
        <label>Numéro d'utilisateur du destinataire
          <input type="number" name="destinataireId" min="1" required [(ngModel)]="formulaire().destinataireId">
        </label>
        <label>Type <input name="type" required maxlength="50" [(ngModel)]="formulaire().type"></label>
        <label>Titre <input name="titre" required maxlength="150" [(ngModel)]="formulaire().titre"></label>
        <label>Message
          <textarea name="message" rows="5" required maxlength="1000" [(ngModel)]="formulaire().message"></textarea>
        </label>
        <button class="bouton" [disabled]="f.invalid || envoi()">Envoyer</button>
      </form>
    </div>
  `,
})
export class CreationNotification {
  private readonly notificationService = inject(NotificationService);
  private readonly messages = inject(MessageService);

  protected readonly formulaire = signal<FormulaireNotification>({ ...VIDE });
  protected readonly envoi = signal(false);

  protected envoyer(): void {
    const { destinataireId, ...reste } = this.formulaire();
    if (destinataireId === null) return;
    this.envoi.set(true);
    this.notificationService.creer({ destinataireId, ...reste }).subscribe({
      next: () => {
        this.envoi.set(false);
        this.formulaire.set({ ...VIDE });
        this.messages.succes('Notification envoyée.');
        this.notificationService.actualiserNonLues();
      },
      error: () => this.envoi.set(false),
    });
  }
}
