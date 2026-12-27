import { Component, OnInit, inject, input, numberAttribute, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Garde, Horaire, Pharmacie, PharmacieMembre } from '../../modeles/pharmacie.modele';
import { Etat, EtatListe } from '../../partage/etat-liste';
import { ListeGardes, ListeHoraires } from '../../partage/horaires-gardes';
import { LibellePipe } from '../../partage/libelle.pipe';
import { MessageService } from '../../partage/message.service';
import { Statut } from '../../partage/statut';
import { AuthentificationService } from '../../securite/authentification.service';
import { PharmacieService } from '../../services/pharmacie.service';

@Component({
  selector: 'app-detail-pharmacie',
  imports: [RouterLink, EtatListe, LibellePipe, ListeGardes, ListeHoraires, Statut],
  templateUrl: './detail-pharmacie.html',
})
export class DetailPharmacie implements OnInit {
  private readonly pharmacieService = inject(PharmacieService);
  protected readonly authentification = inject(AuthentificationService);
  private readonly messages = inject(MessageService);

  readonly id = input.required({ transform: numberAttribute });

  protected readonly etat = signal<Etat>('chargement');
  protected readonly pharmacie = signal<Pharmacie | null>(null);
  protected readonly etatHoraires = signal<Etat>('chargement');
  protected readonly horaires = signal<Horaire[]>([]);
  protected readonly etatGardes = signal<Etat>('chargement');
  /** Gardes en cours et à venir. */
  protected readonly gardes = signal<Garde[]>([]);
  protected readonly etatAdhesion = signal<Etat>('chargement');
  /** Adhésion du pharmacien connecté, active ou en attente ; null s'il n'a rien demandé. */
  protected readonly adhesion = signal<PharmacieMembre | null>(null);
  protected readonly envoi = signal(false);

  ngOnInit(): void {
    this.charger();
  }

  protected charger(): void {
    this.etat.set('chargement');
    this.pharmacieService.trouver(this.id()).subscribe({
      next: (pharmacie) => {
        this.pharmacie.set(pharmacie);
        this.etat.set('pret');
        this.chargerHoraires();
        this.chargerGardes();
        this.chargerAdhesion();
      },
      error: () => this.etat.set('erreur'),
    });
  }

  protected chargerHoraires(): void {
    this.etatHoraires.set('chargement');
    this.pharmacieService.listerHoraires(this.id()).subscribe({
      next: (horaires) => {
        this.horaires.set(horaires);
        this.etatHoraires.set('pret');
      },
      error: () => this.etatHoraires.set('erreur'),
    });
  }

  protected chargerGardes(): void {
    this.etatGardes.set('chargement');
    this.pharmacieService.listerGardes(this.id()).subscribe({
      next: (gardes) => {
        const maintenant = new Date();
        this.gardes.set(gardes.filter((g) => new Date(g.fin) >= maintenant));
        this.etatGardes.set('pret');
      },
      error: () => this.etatGardes.set('erreur'),
    });
  }

  /** L'équipe ne concerne que les pharmaciens : pour les autres rôles, le bloc reste masqué. */
  private chargerAdhesion(): void {
    if (!this.authentification.estPharmacien()) return;
    this.pharmacieService.listerMesPharmacies(true).subscribe({
      next: (pharmacies) => {
        this.adhesion.set(pharmacies.find((p) => p.id === this.id()) ?? null);
        this.etatAdhesion.set('pret');
      },
      error: () => this.etatAdhesion.set('erreur'),
    });
  }

  protected demanderAdhesion(): void {
    this.envoi.set(true);
    this.pharmacieService.demanderAdhesion(this.id()).subscribe({
      next: () => {
        this.envoi.set(false);
        this.messages.succes('Demande envoyée au titulaire de la pharmacie.');
        this.chargerAdhesion();
      },
      error: () => this.envoi.set(false),
    });
  }
}
