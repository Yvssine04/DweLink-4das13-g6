import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Pharmacie, StatutPharmacie } from '../../modeles/pharmacie.modele';
import { Etat, EtatListe } from '../../partage/etat-liste';
import { MessageService } from '../../partage/message.service';
import { simplifier } from '../../partage/simplifier';
import { plusRecentsDabord } from '../../partage/tri';
import { PharmacieService } from '../../services/pharmacie.service';

/** Toutes les pharmacies, un onglet par statut. */
@Component({
  selector: 'app-validation-pharmacies',
  imports: [RouterLink, EtatListe],
  templateUrl: './validation-pharmacies.html',
})
export class ValidationPharmacies {
  private readonly pharmacieService = inject(PharmacieService);
  private readonly messages = inject(MessageService);

  protected readonly onglets: { statut: StatutPharmacie; titre: string; icone: string; couleur: string }[] = [
    { statut: 'EN_ATTENTE', titre: 'En attente', icone: 'bi-hourglass-split', couleur: 'tuile-orange' },
    { statut: 'VALIDEE', titre: 'Validées', icone: 'bi-check2-circle', couleur: 'tuile-verte' },
    { statut: 'SUSPENDUE', titre: 'Suspendues', icone: 'bi-pause-circle', couleur: 'tuile-rose' },
  ];
  protected readonly statut = signal<StatutPharmacie>('EN_ATTENTE');
  protected readonly recherche = signal('');
  protected readonly etat = signal<Etat>('chargement');
  protected readonly envoi = signal(false);
  /** Pharmacie dont le refus ou la suspension attend une confirmation. */
  protected readonly aConfirmer = signal<number | null>(null);

  /** Tous statuts confondus : changer d'onglet ne recharge rien. */
  private readonly pharmacies = signal<Pharmacie[]>([]);
  protected readonly nombres = computed(() => {
    const nombres: Record<StatutPharmacie, number> = { EN_ATTENTE: 0, VALIDEE: 0, SUSPENDUE: 0 };
    for (const p of this.pharmacies()) nombres[p.statut]++;
    return nombres;
  });
  protected readonly affichees = computed(() => {
    const recherche = simplifier(this.recherche());
    return this.pharmacies().filter(
      (p) => p.statut === this.statut() && simplifier(`${p.nom} ${p.ville} ${p.numeroAutorisation}`).includes(recherche),
    );
  });

  constructor() {
    this.charger();
  }

  protected charger(): void {
    this.etat.set('chargement');
    this.pharmacieService.listerPourAdmin().subscribe({
      next: (pharmacies) => {
        this.pharmacies.set(plusRecentsDabord(pharmacies));
        this.etat.set('pret');
      },
      error: () => this.etat.set('erreur'),
    });
  }

  protected valider(pharmacie: Pharmacie): void {
    this.changerStatut(pharmacie, 'VALIDEE', `« ${pharmacie.nom} » est validée.`);
  }

  /** Le backend n'a pas de statut « refusée » : un refus suspend la pharmacie. */
  protected suspendre(pharmacie: Pharmacie): void {
    const resultat = pharmacie.statut === 'EN_ATTENTE' ? 'refusée' : 'suspendue';
    this.changerStatut(pharmacie, 'SUSPENDUE', `« ${pharmacie.nom} » est ${resultat}.`);
  }

  private changerStatut(pharmacie: Pharmacie, statut: StatutPharmacie, message: string): void {
    this.envoi.set(true);
    this.pharmacieService.changerStatut(pharmacie.id, statut).subscribe({
      next: () => {
        this.envoi.set(false);
        this.aConfirmer.set(null);
        this.messages.succes(message);
        this.pharmacies.update((liste) => liste.map((p) => (p.id === pharmacie.id ? { ...p, statut } : p)));
        this.pharmacieService.actualiserEnAttente();
      },
      error: () => this.envoi.set(false),
    });
  }
}
