import { Component, OnInit, inject, signal } from '@angular/core';
import { forkJoin } from 'rxjs';
import { ContactUtilisateur, Utilisateur } from '../../modeles/utilisateur.modele';
import { Etat, EtatListe } from '../../partage/etat-liste';
import { LibellePipe } from '../../partage/libelle.pipe';
import { Statut } from '../../partage/statut';
import { AuthentificationService } from '../../securite/authentification.service';
import { UtilisateurService } from '../../services/utilisateur.service';

@Component({
  selector: 'app-mon-profil',
  imports: [EtatListe, LibellePipe, Statut],
  templateUrl: './mon-profil.html',
})
export class MonProfil implements OnInit {
  private readonly utilisateurService = inject(UtilisateurService);
  protected readonly authentification = inject(AuthentificationService);

  protected readonly etat = signal<Etat>('chargement');
  protected readonly profil = signal<{ utilisateur: Utilisateur; contact: ContactUtilisateur } | null>(null);

  ngOnInit(): void {
    this.charger();
  }

  protected charger(): void {
    const id = this.authentification.utilisateurId();
    if (id === null) {
      this.etat.set('pret');
      return;
    }
    this.etat.set('chargement');
    forkJoin({
      utilisateur: this.utilisateurService.trouver(id),
      contact: this.utilisateurService.trouverContact(id),
    }).subscribe({
      next: (profil) => {
        this.profil.set(profil);
        this.etat.set('pret');
      },
      error: () => this.etat.set('erreur'),
    });
  }
}
