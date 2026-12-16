import { DatePipe } from '@angular/common';
import { Component, effect, inject, input, numberAttribute, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Medicament, PrincipeActif } from '../../modeles/catalogue.modele';
import { Etat, EtatListe } from '../../partage/etat-liste';
import { LibellePipe } from '../../partage/libelle.pipe';
import { MessageService } from '../../partage/message.service';
import { Statut } from '../../partage/statut';
import { AuthentificationService } from '../../securite/authentification.service';
import { CatalogueService } from '../../services/catalogue.service';
import { environment } from '../../../environments/environment';

interface FormulaireComposition {
  principeActifId: number | null;
  dosage: number | null;
  unite: string;
}

const COMPOSITION_VIDE: FormulaireComposition = { principeActifId: null, dosage: null, unite: 'mg' };
const TAILLE_MAX_IMAGE = 2 * 1024 * 1024; 

@Component({
  selector: 'app-detail-medicament',
  imports: [DatePipe, FormsModule, RouterLink, EtatListe, LibellePipe, Statut],
  templateUrl: './detail-medicament.html',
})
export class DetailMedicament {
  private readonly catalogueService = inject(CatalogueService);
  private readonly messages = inject(MessageService);
  protected readonly authentification = inject(AuthentificationService);

  
  protected readonly imagesUrl = environment.imagesUrl;

  readonly id = input.required({ transform: numberAttribute });

  protected readonly etat = signal<Etat>('chargement');
  protected readonly medicament = signal<Medicament | null>(null);
  protected readonly equivalents = signal<Medicament[]>([]);
  protected readonly principes = signal<PrincipeActif[]>([]);
  protected readonly composition = signal<FormulaireComposition>({ ...COMPOSITION_VIDE });
  protected readonly envoi = signal(false);

  constructor() {
    
    effect(() => {
      this.id();
      untracked(() => this.charger());
    });
    if (this.authentification.estAdmin()) {
      this.catalogueService.rechercherPrincipesActifs().subscribe({
        next: (principes) => this.principes.set(principes),
        error: () => {},
      });
    }
  }

  protected charger(): void {
    this.etat.set('chargement');
    this.medicament.set(null);
    this.equivalents.set([]);
    this.catalogueService.trouver(this.id()).subscribe({
      next: (medicament) => {
        this.medicament.set(medicament);
        this.etat.set('pret');
        this.chargerEquivalents();
      },
      error: () => this.etat.set('erreur'),
    });
  }

  private chargerEquivalents(): void {
    this.catalogueService.listerEquivalents(this.id()).subscribe({
      next: (equivalents) => this.equivalents.set(equivalents),
      error: () => {},
    });
  }

  protected retirer(m: Medicament): void {
    if (!confirm(`Retirer « ${m.nomCommercial} » du marché ? Cette action est définitive.`)) return;
    const administrateurId = this.authentification.utilisateurId();
    if (!administrateurId) return;
    this.catalogueService.retirer(m.id, administrateurId).subscribe({
      next: (modifie) => {
        this.medicament.set(modifie);
        this.messages.succes('Médicament retiré du marché.');
      },
      error: () => {},
    });
  }

  protected ajouterComposition(m: Medicament): void {
    const { principeActifId, dosage, unite } = this.composition();
    if (principeActifId === null || dosage === null) return;
    this.envoi.set(true);
    this.catalogueService.ajouterComposition(m.id, { principeActifId, dosage, unite }).subscribe({
      next: (modifie) => {
        this.envoi.set(false);
        this.medicament.set(modifie);
        this.composition.set({ ...COMPOSITION_VIDE });
        this.messages.succes('Principe actif ajouté.');
        this.chargerEquivalents();
      },
      error: () => this.envoi.set(false),
    });
  }

  protected supprimerComposition(m: Medicament, compositionId: number): void {
    if (!confirm('Retirer ce principe actif de la composition ?')) return;
    this.catalogueService.supprimerComposition(m.id, compositionId).subscribe({
      next: () => {
        this.messages.succes('Principe actif retiré.');
        this.charger();
      },
      error: () => {},
    });
  }

  protected envoyerImage(m: Medicament, champ: HTMLInputElement): void {
    const fichier = champ.files?.[0];
    if (!fichier) return;
    champ.value = '';
    if (fichier.size > TAILLE_MAX_IMAGE) {
      this.messages.erreur("L'image dépasse 2 Mo. Choisissez un fichier plus léger.");
      return;
    }
    this.envoi.set(true);
    this.catalogueService.ajouterImage(m.id, fichier).subscribe({
      next: (modifie) => {
        this.envoi.set(false);
        this.medicament.set(modifie);
        this.messages.succes('Image enregistrée.');
      },
      error: () => this.envoi.set(false),
    });
  }

  protected supprimerImage(m: Medicament): void {
    if (!confirm("Supprimer l'image de ce médicament ?")) return;
    this.catalogueService.supprimerImage(m.id).subscribe({
      next: () => {
        this.medicament.set({ ...m, imageUrl: null });
        this.messages.succes('Image supprimée.');
      },
      error: () => {},
    });
  }
}
