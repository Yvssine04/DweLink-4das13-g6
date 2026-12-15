import { Component, inject } from '@angular/core';
import { MessageService } from './message.service';

@Component({
  selector: 'app-messages',
  template: `
    <div class="messages" aria-live="polite">
      @for (message of service.messages(); track message.id) {
        <div class="message" [class.message-erreur]="message.type === 'erreur'">
          <span>{{ message.texte }}</span>
          <button type="button" aria-label="Fermer le message" (click)="service.fermer(message.id)">×</button>
        </div>
      }
    </div>
  `,
})
export class Messages {
  protected readonly service = inject(MessageService);
}
