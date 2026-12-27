import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { NotificationDweLink } from '../../modeles/notification.modele';
import { AuthentificationService } from '../../securite/authentification.service';
import { Etat, EtatListe } from '../../partage/etat-liste';
import { LibellePipe } from '../../partage/libelle.pipe';
import { MessageService } from '../../partage/message.service';
import { apparenceNotification, ilYa, lienNotification } from '../../partage/notification-apparence';
import { plusRecentsDabord } from '../../partage/tri';
import { NotificationService } from '../../services/notification.service';

type Filtre = 'toutes' | 'non-lues' | 'lues';

interface Groupe {
  titre: string;
  notifications: NotificationDweLink[];
}

const JOUR_MS = 86_400_000;

@Component({
  selector: 'app-liste-notifications',
  imports: [DatePipe, RouterLink, EtatListe, LibellePipe],
  templateUrl: './liste-notifications.html',
})
export class ListeNotifications implements OnInit {
  protected readonly notificationService = inject(NotificationService);
  private readonly messages = inject(MessageService);
  private readonly router = inject(Router);
  private readonly authentification = inject(AuthentificationService);

  protected readonly apparence = apparenceNotification;
  protected readonly ilYa = ilYa;

  protected readonly filtre = signal<Filtre>('toutes');
  protected readonly etat = signal<Etat>('chargement');
  protected readonly notifications = signal<NotificationDweLink[]>([]);

  protected readonly nombreNonLues = computed(() => this.notifications().filter((n) => !n.lue).length);
  protected readonly nombreLues = computed(() => this.notifications().length - this.nombreNonLues());

  protected readonly groupes = computed<Groupe[]>(() => {
    const filtre = this.filtre();
    const debutJour = new Date().setHours(0, 0, 0, 0);
    const groupes: Groupe[] = [
      { titre: "Aujourd'hui", notifications: [] },
      { titre: 'Hier', notifications: [] },
      { titre: 'Cette semaine', notifications: [] },
      { titre: 'Plus ancien', notifications: [] },
    ];
    for (const n of this.notifications()) {
      if (filtre === 'non-lues' && n.lue) continue;
      if (filtre === 'lues' && !n.lue) continue;
      const date = new Date(n.dateCreation).getTime();
      const index = date >= debutJour ? 0 : date >= debutJour - JOUR_MS ? 1 : date >= debutJour - 6 * JOUR_MS ? 2 : 3;
      groupes[index].notifications.push(n);
    }
    return groupes.filter((g) => g.notifications.length > 0);
  });

  ngOnInit(): void {
    this.charger();
  }

  protected charger(): void {
    this.etat.set('chargement');
    this.notificationService.lister().subscribe({
      next: (liste) => {
        this.notifications.set(plusRecentsDabord(liste, 'dateCreation'));
        this.etat.set('pret');
      },
      error: () => this.etat.set('erreur'),
    });
    this.notificationService.actualiserNonLues();
  }

  protected ouvrir(n: NotificationDweLink): void {
    if (!n.lue) this.marquerLue(n);
    this.router.navigateByUrl(lienNotification(n, this.authentification.estAdmin()));
  }

  protected marquerLue(notification: NotificationDweLink, evenement?: Event): void {
    evenement?.stopPropagation();
    this.notifications.update((liste) => liste.map((n) => (n.id === notification.id ? { ...n, lue: true } : n)));
    this.notificationService.marquerCommeLue(notification.id).subscribe({ error: () => this.charger() });
  }

  protected toutMarquerLu(): void {
    this.notificationService.toutMarquerCommeLu().subscribe({
      next: () => {
        this.messages.succes('Toutes les notifications sont lues.');
        this.notifications.update((liste) => liste.map((n) => ({ ...n, lue: true })));
      },
      error: () => {},
    });
  }
}