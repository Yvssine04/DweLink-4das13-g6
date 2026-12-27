import { DatePipe } from '@angular/common';
import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Garde, GardeRequete, Horaire, HoraireRequete, JOURS_SEMAINE, Membre, PharmacieMembre, nomMembre } from '../../modeles/pharmacie.modele';
import { ChoixPharmacie } from '../../partage/choix-pharmacie';
import { dateHeureLocale } from '../../partage/dates';
import { Etat, EtatListe } from '../../partage/etat-liste';
import { ListeHoraires } from '../../partage/horaires-gardes';
import { LibellePipe } from '../../partage/libelle.pipe';
import { MessageService } from '../../partage/message.service';
import { Statut } from '../../partage/statut';
import { plusRecentsDabord } from '../../partage/tri';
import { PharmacieService } from '../../services/pharmacie.service';

/** Le minimum du formulaire de garde suit l'heure, même si la page reste ouverte. */
const RAFRAICHISSEMENT_HEURE_MS = 15_000;

type Onglet = 'equipe' | 'horaires' | 'gardes';

interface LigneHoraire extends HoraireRequete {
  ouvert: boolean;
}

/** Une ligne par jour, préremplie avec les horaires enregistrés (horaires proposés s'il n'y en a aucun). */
function lignesHoraires(enregistres: Horaire[]): LigneHoraire[] {
  return JOURS_SEMAINE.map((jour) => {
    const horaire = enregistres.find((h) => h.jour === jour);
    return {
      jour,
      ouvert: enregistres.length > 0 ? horaire !== undefined : jour !== 'DIMANCHE',
      heureOuverture: horaire?.heureOuverture.slice(0, 5) ?? '08:00',
      heureFermeture: horaire?.heureFermeture.slice(0, 5) ?? '19:00',
    };
  });
}

/** « 08:30 » devient 510. */
function minutes(heure: string): number {
  const [h, m] = heure.split(':').map(Number);
  return h * 60 + m;
}

@Component({
  selector: 'app-ma-pharmacie',
  imports: [DatePipe, FormsModule, RouterLink, ChoixPharmacie, EtatListe, LibellePipe, ListeHoraires, Statut],
  templateUrl: './ma-pharmacie.html',
})
export class MaPharmacie {
  private readonly pharmacieService = inject(PharmacieService);
  private readonly messages = inject(MessageService);

  protected readonly pharmacie = signal<PharmacieMembre | null>(null);
  protected readonly etatMembres = signal<Etat>('chargement');
  protected readonly membres = signal<Membre[]>([]);
  protected readonly envoi = signal(false);

  protected readonly etatHoraires = signal<Etat>('chargement');
  protected readonly horaires = signal<Horaire[]>([]);
  protected readonly lignes = signal<LigneHoraire[]>([]);

  protected readonly etatGardes = signal<Etat>('chargement');
  protected readonly gardes = signal<Garde[]>([]);
  protected readonly garde = signal<GardeRequete>({ debut: '', fin: '' });
  private readonly maintenant = signal(new Date());
  protected readonly debutMinimal = computed(() => dateHeureLocale(this.maintenant()));

  protected readonly nomMembre = nomMembre;
  protected readonly onglet = signal<Onglet>('equipe');
  /** getDay() commence le dimanche, JOURS_SEMAINE commence le lundi. */
  protected readonly jourActuel = JOURS_SEMAINE[(new Date().getDay() + 6) % 7];

  protected readonly demandes = computed(() => this.membres().filter((m) => m.statut === 'EN_ATTENTE').length);
  protected readonly actifs = computed(() => this.membres().filter((m) => m.statut === 'ACTIF').length);
  protected readonly plusieursPlages = computed(() => new Set(this.horaires().map((h) => h.jour)).size < this.horaires().length);
  protected readonly resumeDuJour = computed(() => {
    if (this.horaires().length === 0) return 'Aucun horaire enregistré';
    const plages = this.horaires().filter((h) => h.jour === this.jourActuel);
    if (plages.length === 0) return "Fermée aujourd'hui";
    return "Aujourd'hui : " + plages.map((h) => `${h.heureOuverture.slice(0, 5)} - ${h.heureFermeture.slice(0, 5)}`).join(', ');
  });
  /** Gardes en cours et à venir d'abord, puis les gardes passées, de la plus récente à la plus ancienne. */
  protected readonly gardesTriees = computed(() => {
    const parDebut = [...this.gardes()].sort((a, b) => a.debut.localeCompare(b.debut));
    const passees = plusRecentsDabord(parDebut.filter((g) => this.etatGarde(g) === 'passee'), 'debut');
    return [...parDebut.filter((g) => this.etatGarde(g) !== 'passee'), ...passees];
  });
  protected readonly prochaineGarde = computed(() => this.gardesTriees().find((g) => this.etatGarde(g) !== 'passee') ?? null);

  constructor() {
    const horloge = setInterval(() => this.maintenant.set(new Date()), RAFRAICHISSEMENT_HEURE_MS);
    inject(DestroyRef).onDestroy(() => clearInterval(horloge));
  }

  protected choisir(pharmacie: PharmacieMembre): void {
    this.pharmacie.set(pharmacie);
    // Rien de la pharmacie précédente ne doit rester affiché pendant le chargement
    this.membres.set([]);
    this.horaires.set([]);
    this.gardes.set([]);
    if (pharmacie.role !== 'TITULAIRE' && this.onglet() === 'equipe') this.onglet.set('horaires');
    this.garde.set({ debut: '', fin: '' });
    // La liste de l'équipe est réservée au titulaire
    if (pharmacie.role === 'TITULAIRE') this.chargerMembres(pharmacie.id);
    this.chargerHoraires(pharmacie.id);
    this.chargerGardes(pharmacie.id);
  }

  protected chargerHoraires(id: number): void {
    this.etatHoraires.set('chargement');
    this.pharmacieService.listerHoraires(id).subscribe({
      next: (horaires) => {
        // Réponse tardive d'une autre pharmacie : elle ne doit pas préremplir ce formulaire
        if (this.pharmacie()?.id !== id) return;
        this.afficherHoraires(horaires);
        this.etatHoraires.set('pret');
      },
      error: () => this.etatHoraires.set('erreur'),
    });
  }

  private afficherHoraires(horaires: Horaire[]): void {
    this.horaires.set(horaires);
    this.lignes.set(lignesHoraires(horaires));
  }

  protected chargerGardes(id: number): void {
    this.etatGardes.set('chargement');
    this.pharmacieService.listerGardes(id).subscribe({
      next: (gardes) => {
        if (this.pharmacie()?.id !== id) return;
        this.gardes.set(gardes);
        this.etatGardes.set('pret');
      },
      error: () => this.etatGardes.set('erreur'),
    });
  }

  protected chargerMembres(id: number): void {
    this.etatMembres.set('chargement');
    this.membres.set([]);
    this.pharmacieService.listerMembres(id).subscribe({
      next: (membres) => {
        if (this.pharmacie()?.id !== id) return;
        this.membres.set(plusRecentsDabord(membres));
        this.etatMembres.set('pret');
      },
      error: () => this.etatMembres.set('erreur'),
    });
  }

  protected etatGarde(garde: Garde): 'en-cours' | 'a-venir' | 'passee' {
    const maintenant = Date.now();
    if (new Date(garde.fin).getTime() <= maintenant) return 'passee';
    return new Date(garde.debut).getTime() <= maintenant ? 'en-cours' : 'a-venir';
  }

  /** Place d'une heure sur la frise de 24 heures, en pourcentage. */
  protected position(heure: string): number {
    return heure ? (minutes(heure) / 1440) * 100 : 0;
  }

  protected largeur(ligne: LigneHoraire): number {
    return Math.max(0, this.position(ligne.heureFermeture) - this.position(ligne.heureOuverture));
  }

  protected heuresInvalides(): boolean {
    return this.lignes().some((h) => h.ouvert && (!h.heureOuverture || h.heureFermeture <= h.heureOuverture));
  }

  /** Copie les heures du premier jour ouvert sur les autres jours ouverts. */
  protected copierPremierJour(): void {
    const modele = this.lignes().find((h) => h.ouvert);
    if (!modele) return;
    const { heureOuverture, heureFermeture } = modele;
    this.lignes.update((lignes) => lignes.map((h) => (h.ouvert ? { ...h, heureOuverture, heureFermeture } : h)));
  }

  protected enregistrerHoraires(id: number): void {
    const horaires = this.lignes().filter((h) => h.ouvert).map(({ ouvert: _ouvert, ...horaire }) => horaire);
    this.envoi.set(true);
    this.pharmacieService.remplacerHoraires(id, horaires).subscribe({
      next: (enregistres) => {
        this.envoi.set(false);
        if (this.pharmacie()?.id === id) this.afficherHoraires(enregistres);
        this.messages.succes('Horaires enregistrés.');
      },
      error: () => this.envoi.set(false),
    });
  }

  protected debutPasse(): boolean {
    const { debut } = this.garde();
    return !!debut && new Date(debut) < this.maintenant();
  }

  protected ajouterGarde(id: number): void {
    // L'heure a pu avancer depuis le dernier rafraîchissement
    this.maintenant.set(new Date());
    if (this.debutPasse()) return;
    this.envoi.set(true);
    this.pharmacieService.ajouterGarde(id, this.garde()).subscribe({
      next: () => {
        this.envoi.set(false);
        this.garde.set({ debut: '', fin: '' });
        this.messages.succes('Garde ajoutée.');
        this.chargerGardes(id);
      },
      error: () => this.envoi.set(false),
    });
  }

  protected decider(membre: Membre, statut: 'ACTIF' | 'REFUSE'): void {
    this.envoi.set(true);
    this.pharmacieService.deciderMembre(membre.pharmacieId, membre.id, statut).subscribe({
      next: () => {
        this.envoi.set(false);
        this.messages.succes(statut === 'ACTIF' ? 'Membre accepté.' : 'Demande refusée.');
        this.chargerMembres(membre.pharmacieId);
      },
      error: () => this.envoi.set(false),
    });
  }

  protected retirer(membre: Membre): void {
    if (!confirm(`Retirer ${nomMembre(membre)} de la pharmacie ?`)) return;
    this.envoi.set(true);
    this.pharmacieService.retirerMembre(membre.pharmacieId, membre.id).subscribe({
      next: () => {
        this.envoi.set(false);
        this.messages.succes('Membre retiré.');
        this.chargerMembres(membre.pharmacieId);
      },
      error: () => this.envoi.set(false),
    });
  }
}
