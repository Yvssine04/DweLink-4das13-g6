import { Injectable, computed, inject, signal } from '@angular/core';
import { Medicament } from '../modeles/catalogue.modele';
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

  private readonly nomsMedicaments = computed(() => new Map(this.medicaments().map((m) => [m.id, m.nomCommercial])));
  private readonly nomsPharmacies = computed(() => new Map(this.pharmacies().map((p) => [p.id, p.nom])));

  // En cas d'échec, l'intercepteur affiche l'erreur et les pages montrent les identifiants.

  chargerMedicaments(): void {
    this.catalogueService.rechercher().subscribe({ next: (liste) => this.medicaments.set(liste), error: () => {} });
  }

  chargerPharmacies(): void {
    this.pharmacieService.rechercher().subscribe({ next: (liste) => this.pharmacies.set(liste), error: () => {} });
  }

  nomMedicament(id: number): string {
    return this.nomsMedicaments().get(id) ?? `Médicament n° ${id}`;
  }

  nomPharmacie(id: number): string {
    return this.nomsPharmacies().get(id) ?? `Pharmacie n° ${id}`;
  }
}
