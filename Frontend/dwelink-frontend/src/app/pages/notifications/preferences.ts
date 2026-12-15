import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { PreferenceRequete } from '../../modeles/notification.modele';
import { Etat, EtatListe } from '../../partage/etat-liste';
import { MessageService } from '../../partage/message.service';
import { NotificationService } from '../../services/notification.service';

@Component({
  selector: 'app-preferences',
  imports: [FormsModule, EtatListe],
  template: `
    <div class="page-etroite">
      <h1>Préférences de notification</h1>
      <app-etat-liste [etat]="etat()" (reessayer)="charger()" />
      @if (preferences(); as p) {
        <form class="carte" (ngSubmit)="enregistrer(p)">
          <label class="case"><input type="checkbox" name="application" [(ngModel)]="p.applicationActivee"> Dans l'application</label>
          <label class="case"><input type="checkbox" name="email" [(ngModel)]="p.emailActive"> Par email</label>
          <button class="bouton" [disabled]="envoi()">Enregistrer</button>
        </form>
      }
    </div>
  `,
})
export class Preferences implements OnInit {
  private readonly notificationService = inject(NotificationService);
  private readonly messages = inject(MessageService);

  protected readonly etat = signal<Etat>('chargement');
  protected readonly preferences = signal<PreferenceRequete | null>(null);
  protected readonly envoi = signal(false);

  ngOnInit(): void {
    this.charger();
  }

  protected charger(): void {
    this.etat.set('chargement');
    this.notificationService.trouverPreferences().subscribe({
      next: ({ applicationActivee, emailActive }) => {
        this.preferences.set({ applicationActivee, emailActive });
        this.etat.set('pret');
      },
      error: () => this.etat.set('erreur'),
    });
  }

  protected enregistrer(preferences: PreferenceRequete): void {
    this.envoi.set(true);
    this.notificationService.modifierPreferences(preferences).subscribe({
      next: () => {
        this.envoi.set(false);
        this.messages.succes('Préférences enregistrées.');
      },
      error: () => this.envoi.set(false),
    });
  }
}
