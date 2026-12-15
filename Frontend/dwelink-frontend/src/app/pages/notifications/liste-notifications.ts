import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { NotificationDweLink } from '../../modeles/notification.modele';
import { Etat, EtatListe } from '../../partage/etat-liste';
import { LibellePipe } from '../../partage/libelle.pipe';
import { MessageService } from '../../partage/message.service';
import { NotificationService } from '../../services/notification.service';

@Component({
  selector: 'app-liste-notifications',
  imports: [DatePipe, FormsModule, RouterLink, EtatListe, LibellePipe],
  templateUrl: './liste-notifications.html',
})
export class ListeNotifications implements OnInit {
  protected readonly notificationService = inject(NotificationService);
  private readonly messages = inject(MessageService);

  /** null = toutes, false = non lues, true = lues */
  protected filtre: boolean | null = null;
  protected readonly etat = signal<Etat>('chargement');
  protected readonly notifications = signal<NotificationDweLink[]>([]);

  ngOnInit(): void {
    this.charger();
  }

  protected charger(): void {
    this.etat.set('chargement');
    this.notifications.set([]);
    this.notificationService.lister(this.filtre).subscribe({
      next: (notifications) => {
        this.notifications.set(notifications);
        this.etat.set('pret');
      },
      error: () => this.etat.set('erreur'),
    });
    this.notificationService.actualiserNonLues();
  }

  protected marquerLue(notification: NotificationDweLink): void {
    this.notificationService.marquerCommeLue(notification.id).subscribe({
      next: (lue) => this.notifications.update((liste) => liste.map((n) => (n.id === lue.id ? lue : n))),
      error: () => {},
    });
  }

  protected toutMarquerLu(): void {
    this.notificationService.toutMarquerCommeLu().subscribe({
      next: () => {
        this.messages.succes('Toutes les notifications sont lues.');
        this.charger();
      },
      error: () => {},
    });
  }
}
