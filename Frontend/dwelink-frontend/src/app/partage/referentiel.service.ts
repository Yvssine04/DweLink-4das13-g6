import { Injectable, computed, inject, signal } from '@angular/core';
import { Medicament } from '../modeles/catalogue.modele';
import { DonBase } from '../modeles/don.modele';
import { Pharmacie } from '../modeles/pharmacie.modele';
import { CatalogueService } from '../services/catalogue.service';
import { PharmacieService } from '../services/pharmacie.service';

/**
 * Les services stock, réservations et dons ne renvoient que des identifiants.
 * Ce référentiel charge le catalogue et les pharmacies validées pour afficher leurs noms.
 */
@Injectable({ providedIn: 'root' })
export class ReferentielService {
  private readonly catalogueService = inject(CatalogueService);
  private readonly pharmacieService = inject(PharmacieService);

  readonly medicaments = signal<Medicament[]>([]);
  readonly pharmacies = signal<Pharmacie[]>([]);
  readonly medicamentsActifs = computed(() => this.medicaments().filter((m) => m.statut === 'ACTIF'));

  private readonly medicamentsParId = computed(() => new Map(this.medicaments().map((m) => [m.id, m])));
  private readonly nomsPharmacies = computed(() => new Map(this.pharmacies().map((p) => [p.id, p.nom])));

  // En cas d'échec, l'intercepteur affiche l'erreur et les pages montrent les identifiants.

  chargerMedicaments(): void {
    this.catalogueService.rechercher().subscribe({ next: (liste) => this.medicaments.set(liste), error: () => {} });
  }

  chargerPharmacies(): void {
    this.pharmacieService.rechercher().subscribe({ next: (liste) => this.pharmacies.set(liste), error: () => {} });
  }

  medicament(id: number | null): Medicament | undefined {
    return id === null ? undefined : this.medicamentsParId().get(id);
  }

  nomMedicament(id: number): string {
    return this.medicament(id)?.nomCommercial ?? `Médicament n° ${id}`;
  }

  /** Nom du catalogue, ou nom écrit par le donateur si le médicament n'y est pas. */
  nomMedicamentDon(don: Pick<DonBase, 'medicamentId' | 'nomMedicament'>): string {
    return don.medicamentId === null ? (don.nomMedicament ?? 'Médicament hors catalogue') : this.nomMedicament(don.medicamentId);
  }

  nomPharmacie(id: number): string {
    return this.nomsPharmacies().get(id) ?? `Pharmacie n° ${id}`;
  }
}
