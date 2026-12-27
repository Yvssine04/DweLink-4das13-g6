import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Pharmacie } from '../../modeles/pharmacie.modele';
import { CartePharmacie } from '../../partage/carte-pharmacie';
import { Etat, EtatListe } from '../../partage/etat-liste';
import { simplifier } from '../../partage/simplifier';
import { plusRecentsDabord } from '../../partage/tri';
import { PharmacieService } from '../../services/pharmacie.service';

@Component({
  selector: 'app-liste-pharmacies',
  imports: [FormsModule, RouterLink, CartePharmacie, EtatListe],
  templateUrl: './liste-pharmacies.html',
})
export class ListePharmacies implements OnInit {
  private readonly pharmacieService = inject(PharmacieService);

  protected readonly recherche = signal('');
  protected readonly ville = signal('');
  protected readonly deGarde = signal(false);
  protected readonly etat = signal<Etat>('chargement');
  protected readonly pharmacies = signal<Pharmacie[]>([]);

  protected readonly villes = computed(() => [...new Set(this.pharmacies().map((p) => p.ville))].sort((a, b) => a.localeCompare(b, 'fr')));
  protected readonly filtrees = computed(() => {
    const texte = simplifier(this.recherche());
    const ville = this.ville();
    return this.pharmacies().filter(
      (p) => (!ville || p.ville === ville) && simplifier(`${p.nom} ${p.ville} ${p.adresse ?? ''}`).includes(texte),
    );
  });

  ngOnInit(): void {
    this.charger();
  }

  protected charger(): void {
    const deGarde = this.deGarde();
    this.etat.set('chargement');
    this.pharmacies.set([]);
    this.pharmacieService.rechercher('', deGarde).subscribe({
      next: (pharmacies) => {
        // Réponse tardive : l'interrupteur a changé entre-temps
        if (deGarde !== this.deGarde()) return;
        this.pharmacies.set(plusRecentsDabord(pharmacies));
        if (!this.villes().includes(this.ville())) this.ville.set('');
        this.etat.set('pret');
      },
      error: () => {
        if (deGarde === this.deGarde()) this.etat.set('erreur');
      },
    });
  }

  protected changerGarde(deGarde: boolean): void {
    this.deGarde.set(deGarde);
    this.charger();
  }

  protected effacer(): void {
    this.recherche.set('');
    this.ville.set('');
  }
}
