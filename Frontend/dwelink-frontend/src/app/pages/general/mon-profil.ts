import { DatePipe, LowerCasePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Profil, ProfilRequete } from '../../modeles/utilisateur.modele';
import { Etat, EtatListe } from '../../partage/etat-liste';
import { LibellePipe } from '../../partage/libelle.pipe';
import { MessageService } from '../../partage/message.service';
import { MODELES, Personnage } from '../../partage/personnage';
import { AuthentificationService } from '../../securite/authentification.service';
import { ProfilService } from '../../services/profil.service';

@Component({
  selector: 'app-mon-profil',
  imports: [DatePipe, EtatListe, FormsModule, LibellePipe, LowerCasePipe, Personnage, RouterLink],
  templateUrl: './mon-profil.html',
})
export class MonProfil implements OnInit {
  private readonly messages = inject(MessageService);
  protected readonly authentification = inject(AuthentificationService);
  protected readonly profilService = inject(ProfilService);
  protected readonly modeles = MODELES;

  protected readonly etat = signal<Etat>('chargement');
  protected readonly envoi = signal(false);
  protected readonly formulaire = signal<ProfilRequete>({ prenom: '', nom: '', telephone: '', adresse: '' });

  /** Vrai si la saisie diffère du profil enregistré. */
  protected readonly modifie = computed(() => {
    const profil = this.profilService.profil();
    const { prenom, nom, telephone, adresse } = this.formulaire();
    return (
      !!profil &&
      (prenom.trim() !== profil.prenom ||
        nom.trim() !== profil.nom ||
        telephone.trim() !== (profil.telephone ?? '') ||
        adresse.trim() !== (profil.adresse ?? ''))
    );
  });

  ngOnInit(): void {
    this.charger();
  }

  protected charger(): void {
    if (this.authentification.utilisateurId() === null) {
      this.etat.set('pret');
      return;
    }
    this.etat.set('chargement');
    this.profilService.charger().subscribe({
      next: (profil) => {
        this.remplir(profil);
        this.etat.set('pret');
      },
      error: () => this.etat.set('erreur'),
    });
  }

  protected changer(champ: keyof ProfilRequete, valeur: string): void {
    this.formulaire.update((f) => ({ ...f, [champ]: valeur }));
  }

  protected remplir({ prenom, nom, telephone, adresse }: Profil): void {
    this.formulaire.set({ prenom, nom, telephone: telephone ?? '', adresse: adresse ?? '' });
  }

  protected enregistrer(): void {
    const { prenom, nom, telephone, adresse } = this.formulaire();
    this.envoi.set(true);
    const requete = { prenom: prenom.trim(), nom: nom.trim(), telephone: telephone.trim(), adresse: adresse.trim() };
    this.profilService.modifier(requete).subscribe({
      next: (profil) => {
        this.envoi.set(false);
        this.remplir(profil);
        this.messages.succes('Profil enregistré.');
      },
      error: () => this.envoi.set(false),
    });
  }
}
