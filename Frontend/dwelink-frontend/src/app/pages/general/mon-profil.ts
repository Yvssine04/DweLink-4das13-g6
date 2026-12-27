import { DatePipe, LowerCasePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { PharmacieMembre } from '../../modeles/pharmacie.modele';
import { Profil, ProfilRequete } from '../../modeles/utilisateur.modele';
import { Etat, EtatListe } from '../../partage/etat-liste';
import { LibellePipe } from '../../partage/libelle.pipe';
import { MessageService } from '../../partage/message.service';
import { MODELES, Personnage } from '../../partage/personnage';
import { Statut } from '../../partage/statut';
import { plusRecentsDabord } from '../../partage/tri';
import { AuthentificationService } from '../../securite/authentification.service';
import { PharmacieService } from '../../services/pharmacie.service';
import { ProfilService } from '../../services/profil.service';

@Component({
  selector: 'app-mon-profil',
  imports: [DatePipe, EtatListe, FormsModule, LibellePipe, LowerCasePipe, Personnage, RouterLink, Statut],
  templateUrl: './mon-profil.html',
})
export class MonProfil implements OnInit {
  private readonly messages = inject(MessageService);
  private readonly pharmacieService = inject(PharmacieService);
  protected readonly authentification = inject(AuthentificationService);
  protected readonly profilService = inject(ProfilService);
  protected readonly modeles = MODELES;

  protected readonly etat = signal<Etat>('chargement');
  protected readonly envoi = signal(false);
  protected readonly formulaire = signal<ProfilRequete>({
    prenom: '',
    nom: '',
    telephone: '',
    adresse: '',
    langue: 'fr',
    rayonRechercheKm: 10,
  });

  /** Section « Mes pharmacies », réservée aux pharmaciens. */
  protected readonly etatPharmacies = signal<Etat>('chargement');
  protected readonly pharmacies = signal<PharmacieMembre[]>([]);

  /** Vrai si la saisie diffère du profil enregistré. */
  protected readonly modifie = computed(() => {
    const profil = this.profilService.profil();
    const { prenom, nom, telephone, adresse, langue, rayonRechercheKm } = this.formulaire();
    return (
      !!profil &&
      (prenom.trim() !== profil.prenom ||
        nom.trim() !== profil.nom ||
        telephone.trim() !== (profil.telephone ?? '') ||
        adresse.trim() !== (profil.adresse ?? '') ||
        langue !== (profil.langue ?? 'fr') ||
        rayonRechercheKm !== (profil.rayonRechercheKm ?? null))
    );
  });

  ngOnInit(): void {
    this.charger();
    if (this.authentification.estPharmacien()) this.chargerPharmacies();
  }

  protected chargerPharmacies(): void {
    this.etatPharmacies.set('chargement');
    this.pharmacieService.listerMesPharmacies(true).subscribe({
      next: (pharmacies) => {
        this.pharmacies.set(plusRecentsDabord(pharmacies));
        this.etatPharmacies.set('pret');
      },
      error: () => this.etatPharmacies.set('erreur'),
    });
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

  protected changer(champ: keyof ProfilRequete, valeur: string | number | null): void {
    this.formulaire.update((f) => ({ ...f, [champ]: valeur }));
  }

  protected remplir({ prenom, nom, telephone, adresse, langue, rayonRechercheKm }: Profil): void {
    this.formulaire.set({
      prenom,
      nom,
      telephone: telephone ?? '',
      adresse: adresse ?? '',
      langue: langue ?? 'fr',
      rayonRechercheKm: rayonRechercheKm ?? null,
    });
  }

  protected enregistrer(): void {
    const { prenom, nom, telephone, adresse, langue, rayonRechercheKm } = this.formulaire();
    this.envoi.set(true);
    const requete: ProfilRequete = {
      prenom: prenom.trim(),
      nom: nom.trim(),
      telephone: telephone.trim(),
      adresse: adresse.trim(),
      langue,
      rayonRechercheKm: rayonRechercheKm ? Number(rayonRechercheKm) : null,
    };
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
