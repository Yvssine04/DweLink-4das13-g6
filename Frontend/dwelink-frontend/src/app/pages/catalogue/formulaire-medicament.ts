import { Component, OnInit, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { CONSERVATIONS, FORMES, MedicamentModification, PrincipeActif } from '../../modeles/catalogue.modele';
import { Etat, EtatListe } from '../../partage/etat-liste';
import { LibellePipe } from '../../partage/libelle.pipe';
import { MessageService } from '../../partage/message.service';
import { CatalogueService } from '../../services/catalogue.service';

interface LigneComposition {
  principeActifId: number | null;
  dosage: number | null;
  unite: string;
}

const nouvelleLigne = (): LigneComposition => ({ principeActifId: null, dosage: null, unite: 'mg' });

/** Création (avec composition) ou modification (la composition se gère depuis la fiche). */
@Component({
  selector: 'app-formulaire-medicament',
  imports: [FormsModule, RouterLink, EtatListe, LibellePipe],
  templateUrl: './formulaire-medicament.html',
})
export class FormulaireMedicament implements OnInit {
  private readonly catalogueService = inject(CatalogueService);
  private readonly messages = inject(MessageService);
  private readonly router = inject(Router);

  readonly id = input<string>();

  protected readonly formes = FORMES;
  protected readonly conservations = CONSERVATIONS;
  protected readonly etat = signal<Etat>('pret');
  protected readonly envoi = signal(false);
  protected readonly principes = signal<PrincipeActif[]>([]);
  protected readonly lignes = signal<LigneComposition[]>([nouvelleLigne()]);
  protected readonly formulaire = signal<MedicamentModification>({
    nomCommercial: '', codeBarres: '', forme: 'COMPRIME', ordonnanceRequise: false,
    conditionConservation: 'AMBIANTE', stupefiant: false, categorie: '', laboratoire: '',
  });

  ngOnInit(): void {
    this.charger();
  }

  protected charger(): void {
    const id = this.id();
    this.etat.set('chargement');
    if (!id) {
      this.catalogueService.rechercherPrincipesActifs().subscribe({
        next: (principes) => {
          this.principes.set(principes);
          this.etat.set('pret');
        },
        error: () => this.etat.set('erreur'),
      });
      return;
    }
    this.catalogueService.trouver(Number(id)).subscribe({
      next: (m) => {
        this.formulaire.set({
          nomCommercial: m.nomCommercial, codeBarres: m.codeBarres, forme: m.forme,
          ordonnanceRequise: m.ordonnanceRequise, conditionConservation: m.conditionConservation,
          stupefiant: m.stupefiant, categorie: m.categorie, laboratoire: m.laboratoire,
        });
        this.etat.set('pret');
      },
      error: () => this.etat.set('erreur'),
    });
  }

  protected ajouterLigne(): void {
    this.lignes.update((lignes) => [...lignes, nouvelleLigne()]);
  }

  protected retirerLigne(ligne: LigneComposition): void {
    this.lignes.update((lignes) => lignes.filter((l) => l !== ligne));
  }

  protected enregistrer(): void {
    const f = this.formulaire();
    const requete: MedicamentModification = {
      ...f, categorie: f.categorie || null, laboratoire: f.laboratoire || null,
    };
    const id = this.id();
    const compositions = this.lignes().map((l) => ({
      // Le formulaire est invalide tant que ces champs sont vides
      principeActifId: l.principeActifId!, dosage: l.dosage!, unite: l.unite,
    }));
    this.envoi.set(true);
    const appel = id
      ? this.catalogueService.modifier(Number(id), requete)
      : this.catalogueService.creer({ ...requete, compositions });
    appel.subscribe({
      next: (medicament) => {
        this.messages.succes(id ? 'Médicament modifié.' : 'Médicament ajouté au catalogue.');
        void this.router.navigate(['/medicaments', medicament.id]);
      },
      error: () => this.envoi.set(false),
    });
  }
}
