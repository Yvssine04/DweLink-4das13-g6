import { Component, OnInit, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { CONSERVATIONS, FORMES, MedicamentModification, PrincipeActif } from '../../modeles/catalogue.modele';
import { Etat, EtatListe } from '../../partage/etat-liste';
import { LibellePipe } from '../../partage/libelle.pipe';
import { MessageService } from '../../partage/message.service';
import { ICONES_FORMES } from '../../partage/visuel-medicament';
import { CatalogueService } from '../../services/catalogue.service';
import { environment } from '../../../environments/environment';

interface LigneComposition {
  principeActifId: number | null;
  dosage: number | null;
  unite: string;
}

const nouvelleLigne = (): LigneComposition => ({ principeActifId: null, dosage: null, unite: 'mg' });

const TAILLE_MAX_IMAGE = 2 * 1024 * 1024;
const TYPES_IMAGE = ['image/jpeg', 'image/png', 'image/webp'];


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
  protected readonly icones = ICONES_FORMES;
  /** Vrai quand un fichier est glissé au-dessus de la zone de dépôt. */
  protected readonly survol = signal(false);
  protected readonly conservations = CONSERVATIONS;
  protected readonly etat = signal<Etat>('pret');
  protected readonly envoi = signal(false);
  protected readonly principes = signal<PrincipeActif[]>([]);
  protected readonly lignes = signal<LigneComposition[]>([nouvelleLigne()]);
  protected readonly formulaire = signal<MedicamentModification>({
    nomCommercial: '', codeBarres: '', forme: 'COMPRIME', ordonnanceRequise: false,
    conditionConservation: 'AMBIANTE', stupefiant: false, categorie: '', laboratoire: '',
  });


  protected imageFichier: File | null = null;
  
  protected imageApercuUrl: string | null = null;
  
  protected readonly imagesUrl = environment.imagesUrl;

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

  protected selectionnerImage(champ: HTMLInputElement): void {
    const fichier = champ.files?.[0];
    if (!fichier) return;
    this.choisirImage(fichier);
    champ.value = '';
  }

  protected deposer(evenement: DragEvent): void {
    evenement.preventDefault();
    this.survol.set(false);
    const fichier = evenement.dataTransfer?.files[0];
    if (!fichier) return;
    if (!TYPES_IMAGE.includes(fichier.type)) {
      this.messages.erreur('Choisissez une image JPG, PNG ou WEBP.');
      return;
    }
    this.choisirImage(fichier);
  }

  private choisirImage(fichier: File): void {
    if (fichier.size > TAILLE_MAX_IMAGE) {
      this.messages.erreur("L'image dépasse 2 Mo. Choisissez un fichier plus léger.");
      return;
    }
    this.effacerImage();
    this.imageFichier = fichier;
    this.imageApercuUrl = URL.createObjectURL(fichier);
  }

  protected effacerImage(): void {
    this.imageFichier = null;
    if (this.imageApercuUrl) {
      URL.revokeObjectURL(this.imageApercuUrl);
      this.imageApercuUrl = null;
    }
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
      principeActifId: l.principeActifId!, dosage: l.dosage!, unite: l.unite,
    }));
    this.envoi.set(true);
    const appel = id
      ? this.catalogueService.modifier(Number(id), requete)
      : this.catalogueService.creer({ ...requete, compositions });

    appel.subscribe({
      next: (medicament) => {
      
        if (this.imageFichier) {
          this.catalogueService.ajouterImage(medicament.id, this.imageFichier).subscribe({
            next: () => {
              this.messages.succes(id ? 'Médicament modifié avec image.' : 'Médicament ajouté avec image.');
              void this.router.navigate(['/medicaments', medicament.id]);
            },
            error: () => {
              
              this.messages.succes(id ? 'Médicament modifié.' : 'Médicament ajouté.');
              this.messages.erreur("L'image n'a pas pu être enregistrée.");
              void this.router.navigate(['/medicaments', medicament.id]);
            },
          });
        } else {
          this.messages.succes(id ? 'Médicament modifié.' : 'Médicament ajouté au catalogue.');
          void this.router.navigate(['/medicaments', medicament.id]);
        }
      },
      error: () => this.envoi.set(false),
    });
  }
}
