import { Injectable, inject, signal } from '@angular/core';
import { DonService } from '../services/don.service';
import { ReservationService } from '../services/reservation.service';
import { StockService } from '../services/stock.service';
import { PharmacieCouranteService } from './pharmacie-courante.service';

/** null : nombre pas encore reçu, ou service arrêté. */
export interface ResumePharmacie {
  aTraiter: number | null;
  aRetirer: number | null;
  stockFaible: number | null;
  dons: number | null;
}

const VIDE: ResumePharmacie = { aTraiter: null, aRetirer: null, stockFaible: null, dons: null };

/** Ce qui attend le pharmacien dans la pharmacie ouverte, pour le menu de l'espace pharmacien. */
@Injectable({ providedIn: 'root' })
export class ResumePharmacieService {
  private readonly courante = inject(PharmacieCouranteService);
  private readonly reservationService = inject(ReservationService);
  private readonly stockService = inject(StockService);
  private readonly donService = inject(DonService);

  readonly resume = signal<ResumePharmacie>(VIDE);
  private pharmacieId: number | null = null;

  actualiser(): void {
    const id = this.courante.id();
    if (id !== this.pharmacieId) this.resume.set(VIDE);
    this.pharmacieId = id;
    if (id === null) return;

    // Un service arrêté ne doit pas cacher les autres nombres
    const noter = (valeurs: Partial<ResumePharmacie>) => {
      if (id === this.pharmacieId) this.resume.update((r) => ({ ...r, ...valeurs }));
    };
    this.reservationService.listerPourPharmacie(id, '', true).subscribe({
      next: (liste) =>
        noter({
          aTraiter: liste.filter((r) => r.statut === 'EN_ATTENTE').length,
          aRetirer: liste.filter((r) => r.statut === 'CONFIRMEE').length,
        }),
      error: () => noter({ aTraiter: null, aRetirer: null }),
    });
    this.stockService.lister(id, true).subscribe({
      next: (articles) => noter({ stockFaible: articles.filter((a) => a.estFaible).length }),
      error: () => noter({ stockFaible: null }),
    });
    this.donService.compter('EN_ATTENTE', id).subscribe({
      next: (dons) => noter({ dons }),
      error: () => noter({ dons: null }),
    });
  }
}
