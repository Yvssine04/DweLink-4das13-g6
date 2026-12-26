import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PreferenceRequete } from '../../modeles/notification.modele';
import { Etat, EtatListe } from '../../partage/etat-liste';
import { MessageService } from '../../partage/message.service';
import { Personnage } from '../../partage/personnage';
import { AuthentificationService } from '../../securite/authentification.service';
import { NotificationService } from '../../services/notification.service';
import { ProfilService } from '../../services/profil.service';

@Component({
  selector: 'app-preferences',
  imports: [EtatListe, Personnage, RouterLink],
  template: `
    <section class="bandeau-page bandeau-profil">
      <div class="bandeau-page-texte">
        <span class="surtitre-clair"><i class="bi bi-sliders" aria-hidden="true"></i>Préférences</span>
        <h1>Préférences de notification</h1>
        <p>Choisissez comment DweLink vous prévient. Chaque choix est enregistré tout de suite.</p>
        <div class="bandeau-page-chips">
          <a routerLink="/mon-profil" class="chip-action"><i class="bi bi-person-circle" aria-hidden="true"></i>Mon profil</a>
          <a routerLink="/notifications" class="chip-action"><i class="bi bi-bell" aria-hidden="true"></i>Mes notifications</a>
        </div>
      </div>
      <app-personnage class="personnage-bandeau" [tenue]="profil.tenue()" [modele]="profil.personnage()" />
    </section>

    <app-etat-liste [etat]="etat()" (reessayer)="charger()" />

    @if (preferences(); as p) {
      <div class="canaux">
        <label class="canal" [class.actif]="p.applicationActivee">
          <span class="canal-scene" aria-hidden="true">
            <i class="bi bi-bell-fill canal-cloche"></i>
            <span class="canal-bulle"><i class="bi bi-calendar2-check"></i><span><b></b><b></b></span></span>
          </span>
          <span class="canal-texte">
            <strong>Dans l'application</strong>
            <small>Un message sous la cloche, en haut du site.</small>
          </span>
          <span class="interrupteur"><input type="checkbox" role="switch" [checked]="p.applicationActivee" [disabled]="envoi()"
                 (change)="changer($event, 'applicationActivee')"></span>
        </label>

        <label class="canal canal-email" [class.actif]="p.emailActive">
          <span class="canal-scene" aria-hidden="true">
            <span class="canal-enveloppe"><span class="canal-lettre"><b></b><b></b><b></b></span></span>
          </span>
          <span class="canal-texte">
            <strong>Par email</strong>
            <small>À l'adresse {{ profil.profil()?.email ?? authentification.email() }}</small>
          </span>
          <span class="interrupteur"><input type="checkbox" role="switch" [checked]="p.emailActive" [disabled]="envoi()"
                 (change)="changer($event, 'emailActive')"></span>
        </label>
      </div>
    }
  `,
})
export class Preferences implements OnInit {
  private readonly notificationService = inject(NotificationService);
  private readonly messages = inject(MessageService);
  protected readonly authentification = inject(AuthentificationService);
  protected readonly profil = inject(ProfilService);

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

  /** Enregistre le choix tout de suite ; en cas d'échec, l'interrupteur revient à sa position. */
  protected changer(evenement: Event, champ: keyof PreferenceRequete): void {
    const avant = this.preferences();
    if (!avant) return;
    const interrupteur = evenement.target as HTMLInputElement;
    const preferences = { ...avant, [champ]: interrupteur.checked };
    this.preferences.set(preferences);
    this.envoi.set(true);
    this.notificationService.modifierPreferences(preferences).subscribe({
      next: () => {
        this.envoi.set(false);
        this.messages.succes('Préférences enregistrées.');
      },
      error: () => {
        this.envoi.set(false);
        this.preferences.set(avant);
        interrupteur.checked = avant[champ];
      },
    });
  }
}
