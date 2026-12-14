import { formatDate } from '@angular/common';
import { Component, LOCALE_ID, WritableSignal, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Observable } from 'rxjs';
import { StatistiquesNotifications } from '../../modeles/notification.modele';
import { Pharmacie, StatistiquesPharmacies } from '../../modeles/pharmacie.modele';
import { Barres, LigneBarre } from '../../partage/barres';
import { CarteChiffre } from '../../partage/carte-chiffre';
import { Etat, EtatListe } from '../../partage/etat-liste';
import { LibellePipe } from '../../partage/libelle.pipe';
import { MessageService } from '../../partage/message.service';
import { CatalogueService } from '../../services/catalogue.service';
import { DonService } from '../../services/don.service';
import { NotificationService } from '../../services/notification.service';
import { PharmacieService } from '../../services/pharmacie.service';

const NOMBRE_EN_ATTENTE = 5;
const NOMBRE_DE_VILLES = 8;

/** Données d'un bloc de la page, avec leur état de chargement. */
interface Bloc<T> {
  etat: WritableSignal<Etat>;
  donnees: WritableSignal<T | null>;
}

function bloc<T>(): Bloc<T> {
  return { etat: signal<Etat>('chargement'), donnees: signal<T | null>(null) };
}

/** Chaque bloc se charge séparément : un microservice arrêté n'empêche pas d'afficher les autres. */
@Component({
  selector: 'app-tableau-de-bord',
  imports: [RouterLink, Barres, CarteChiffre, EtatListe],
  templateUrl: './tableau-de-bord.html',
})
export class TableauDeBord {
  private readonly pharmacieService = inject(PharmacieService);
  private readonly notificationService = inject(NotificationService);
  private readonly catalogueService = inject(CatalogueService);
  private readonly donService = inject(DonService);
  private readonly messages = inject(MessageService);
  private readonly langue = inject(LOCALE_ID);
  private readonly libelle = new LibellePipe();

  protected readonly pharmacies = bloc<StatistiquesPharmacies>();
  protected readonly notifications = bloc<StatistiquesNotifications>();
  protected readonly medicaments = bloc<number>();
  protected readonly dons = bloc<number>();
  protected readonly enAttente = bloc<Pharmacie[]>();
  protected readonly envoi = signal(false);

  protected readonly nombreEnAttente = computed(() => this.enAttente.donnees()?.length ?? 0);
  protected readonly premieresEnAttente = computed(() => (this.enAttente.donnees() ?? []).slice(0, NOMBRE_EN_ATTENTE));

  protected readonly parStatut = computed(() => this.enBarres(this.pharmacies.donnees()?.parStatut));
  protected readonly parVille = computed(() => this.enBarres(this.pharmacies.donnees()?.parVille).slice(0, NOMBRE_DE_VILLES));
  protected readonly parType = computed(() => this.enBarres(this.notifications.donnees()?.parType));
  protected readonly parStatutEnvoi = computed(() => this.enBarres(this.notifications.donnees()?.parStatutEnvoi));
  protected readonly parJour = computed(() =>
    (this.notifications.donnees()?.septDerniersJours ?? []).map((j) => ({
      libelle: formatDate(j.jour, 'EEE d MMM', this.langue),
      valeur: j.nombre,
    })),
  );

  constructor() {
    this.chargerPharmacies();
    this.chargerEnAttente();
    this.chargerNotifications();
    this.charger(this.medicaments, this.catalogueService.compter());
    this.charger(this.dons, this.donService.compter('EN_ATTENTE'));
  }

  protected chargerPharmacies(): void {
    this.charger(this.pharmacies, this.pharmacieService.trouverStatistiques());
  }

  protected chargerEnAttente(): void {
    this.charger(this.enAttente, this.pharmacieService.listerEnAttente());
  }

  protected chargerNotifications(): void {
    this.charger(this.notifications, this.notificationService.trouverStatistiques());
  }

  protected valider(pharmacie: Pharmacie): void {
    this.envoi.set(true);
    this.pharmacieService.changerStatut(pharmacie.id, 'VALIDEE').subscribe({
      next: () => {
        this.envoi.set(false);
        this.messages.succes(`« ${pharmacie.nom} » est validée.`);
        this.chargerEnAttente();
        this.chargerPharmacies();
      },
      error: () => this.envoi.set(false),
    });
  }

  private charger<T>(bloc: Bloc<T>, appel: Observable<T>): void {
    appel.subscribe({
      next: (donnees) => {
        bloc.donnees.set(donnees);
        bloc.etat.set('pret');
      },
      error: () => bloc.etat.set('erreur'),
    });
  }

  private enBarres(valeurs: Record<string, number> | undefined): LigneBarre[] {
    return Object.entries(valeurs ?? {}).map(([cle, valeur]) => ({ libelle: this.libelle.transform(cle), valeur }));
  }
}
