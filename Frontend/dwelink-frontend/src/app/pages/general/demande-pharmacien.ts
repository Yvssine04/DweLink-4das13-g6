import { DatePipe } from '@angular/common';
import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import {
  DemandePharmacien as DemandePharmacienModele,
  TypeJustificatif,
} from '../../modeles/utilisateur.modele';
import { Etat, EtatListe } from '../../partage/etat-liste';
import { MessageService } from '../../partage/message.service';
import { Statut } from '../../partage/statut';
import { plusRecentsDabord } from '../../partage/tri';
import { AuthentificationService } from '../../securite/authentification.service';
import { UtilisateurService } from '../../services/utilisateur.service';

@Component({
  selector: 'app-demande-pharmacien',
  imports: [DatePipe, EtatListe, FormsModule, Statut],
  templateUrl: './demande-pharmacien.html',
})
export class DemandePharmacien implements OnInit, OnDestroy {
  private readonly utilisateurService = inject(UtilisateurService);
  private readonly messages = inject(MessageService);
  private readonly sanitizer = inject(DomSanitizer);
  protected readonly authentification = inject(AuthentificationService);

  protected readonly etat = signal<Etat>('chargement');
  protected readonly envoi = signal(false);
  protected readonly demandes = signal<DemandePharmacienModele[]>([]);

  protected readonly anneeCourante = new Date().getFullYear();

  protected readonly diplome = signal('');
  protected readonly universite = signal('');
  protected readonly anneeObtention = signal<number | null>(null);
  protected readonly numeroCin = signal('');
  protected readonly anneesExperience = signal<number | null>(null);

  protected readonly typeJustificatif = signal<TypeJustificatif>('DIPLOME');
  protected readonly nomFichier = signal('');
  protected readonly fichierSelectionne = signal<File | null>(null);
  protected readonly apercuUrl = signal<SafeResourceUrl | null>(null);
  protected readonly apercuType = signal<'image' | 'pdf' | null>(null);
  private rawApercuUrl: string | null = null;
  protected readonly envoiJustificatif = signal(false);

  protected readonly aUneDemandeActive = computed(() =>
    this.demandes().some((d) => d.statut === 'DEPOSEE' || d.statut === 'APPROUVEE'),
  );

  protected readonly aUneDemandeApprouvee = computed(() =>
    this.demandes().some((d) => d.statut === 'APPROUVEE'),
  );

  ngOnInit(): void {
    this.charger();
  }

  protected charger(): void {
    this.etat.set('chargement');
    this.utilisateurService.mesDemandesPharmacien().subscribe({
      next: (liste) => {
        this.demandes.set(plusRecentsDabord(liste, 'dateDepot'));
        this.etat.set('pret');
      },
      error: () => this.etat.set('erreur'),
    });
  }

  protected soumettre(): void {
    const annee = this.anneeObtention();
    if (annee === null) return;
    this.envoi.set(true);
    this.utilisateurService
      .deposerDemandePharmacien({
        diplome: this.diplome().trim(),
        universite: this.universite().trim(),
        anneeObtention: Number(annee),
        numeroCin: this.numeroCin().trim(),
        anneesExperience: this.anneesExperience() !== null ? Number(this.anneesExperience()) : null,
      })
      .subscribe({
        next: (demande) => {
          this.envoi.set(false);
          this.diplome.set('');
          this.universite.set('');
          this.anneeObtention.set(null);
          this.numeroCin.set('');
          this.anneesExperience.set(null);
          this.demandes.update((liste) => [demande, ...liste]);
          this.messages.succes('Demande déposée avec succès.');
        },
        error: () => this.envoi.set(false),
      });
  }

  ngOnDestroy(): void {
    this.revoquerApercu();
  }

  private revoquerApercu(): void {
    if (this.rawApercuUrl) {
      URL.revokeObjectURL(this.rawApercuUrl);
      this.rawApercuUrl = null;
    }
    this.apercuUrl.set(null);
    this.apercuType.set(null);
  }

  protected selectionnerFichier(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    this.revoquerApercu();
    if (!file) {
      this.fichierSelectionne.set(null);
      this.nomFichier.set('');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      this.messages.erreur('Le fichier ne doit pas dépasser 5 Mo.');
      input.value = '';
      this.fichierSelectionne.set(null);
      this.nomFichier.set('');
      return;
    }
    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    const isImage = file.type === 'image/jpeg' || file.type === 'image/png'
      || /\.(jpe?g|png)$/i.test(file.name);
    if (!isPdf && !isImage) {
      this.messages.erreur('Format non autorisé. Seuls PDF, JPG et PNG sont acceptés.');
      input.value = '';
      this.fichierSelectionne.set(null);
      this.nomFichier.set('');
      return;
    }
    this.fichierSelectionne.set(file);
    this.nomFichier.set(file.name);
    this.rawApercuUrl = URL.createObjectURL(file);
    this.apercuUrl.set(this.sanitizer.bypassSecurityTrustResourceUrl(this.rawApercuUrl));
    this.apercuType.set(isPdf ? 'pdf' : 'image');
  }

  protected ajouterJustificatif(demandeId: number): void {
    const fichier = this.fichierSelectionne();
    if (!fichier) return;
    this.envoiJustificatif.set(true);
    this.utilisateurService
      .ajouterJustificatif(demandeId, this.typeJustificatif(), fichier)
      .subscribe({
        next: (justif) => {
          this.envoiJustificatif.set(false);
          this.fichierSelectionne.set(null);
          this.nomFichier.set('');
          this.revoquerApercu();
          this.demandes.update((liste) =>
            liste.map((d) =>
              d.id === demandeId
                ? { ...d, justificatifs: [...(d.justificatifs ?? []), justif] }
                : d,
            ),
          );
          this.messages.succes('Justificatif ajouté.');
        },
        error: () => this.envoiJustificatif.set(false),
      });
  }
}
