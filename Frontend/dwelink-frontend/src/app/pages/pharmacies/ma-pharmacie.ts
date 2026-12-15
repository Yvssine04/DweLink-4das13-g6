import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Garde, GardeRequete, Horaire, HoraireRequete, JOURS_SEMAINE, Membre, PharmacieMembre } from '../../modeles/pharmacie.modele';
import { ChoixPharmacie } from '../../partage/choix-pharmacie';
import { Etat, EtatListe } from '../../partage/etat-liste';
import { ListeGardes, ListeHoraires } from '../../partage/horaires-gardes';
import { LibellePipe } from '../../partage/libelle.pipe';
import { MessageService } from '../../partage/message.service';
import { Statut } from '../../partage/statut';
import { PharmacieService } from '../../services/pharmacie.service';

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

@Component({
  selector: 'app-ma-pharmacie',
  imports: [FormsModule, RouterLink, ChoixPharmacie, EtatListe, LibellePipe, ListeGardes, ListeHoraires, Statut],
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

  protected choisir(pharmacie: PharmacieMembre): void {
    this.pharmacie.set(pharmacie);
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
        this.membres.set(membres);
        this.etatMembres.set('pret');
      },
      error: () => this.etatMembres.set('erreur'),
    });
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

  protected ajouterGarde(id: number): void {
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
    this.pharmacieService.deciderMembre(membre.pharmacieId, membre.id, statut).subscribe({
      next: () => {
        this.messages.succes(statut === 'ACTIF' ? 'Membre accepté.' : 'Demande refusée.');
        this.chargerMembres(membre.pharmacieId);
      },
      error: () => {},
    });
  }

  protected retirer(membre: Membre): void {
    if (!confirm(`Retirer l'utilisateur n° ${membre.utilisateurId} de la pharmacie ?`)) return;
    this.pharmacieService.retirerMembre(membre.pharmacieId, membre.id).subscribe({
      next: () => {
        this.messages.succes('Membre retiré.');
        this.chargerMembres(membre.pharmacieId);
      },
      error: () => {},
    });
  }
}
