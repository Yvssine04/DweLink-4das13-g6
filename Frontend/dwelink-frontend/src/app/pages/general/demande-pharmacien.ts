import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  DemandePharmacien as DemandePharmacienModele,
  TypeJustificatif,
} from '../../modeles/utilisateur.modele';
import { Etat, EtatListe } from '../../partage/etat-liste';
import { MessageService } from '../../partage/message.service';
import { Statut } from '../../partage/statut';
import { AuthentificationService } from '../../securite/authentification.service';
import { UtilisateurService } from '../../services/utilisateur.service';

@Component({
  selector: 'app-demande-pharmacien',
  imports: [DatePipe, EtatListe, FormsModule, Statut],
  templateUrl: './demande-pharmacien.html',
})
export class DemandePharmacien implements OnInit {
  private readonly utilisateurService = inject(UtilisateurService);
  private readonly messages = inject(MessageService);
  protected readonly authentification = inject(AuthentificationService);

  protected readonly etat = signal<Etat>('chargement');
  protected readonly envoi = signal(false);
  protected readonly demandes = signal<DemandePharmacienModele[]>([]);

  protected readonly numeroOrdre = signal('');
  protected readonly diplome = signal('');

  protected readonly typeJustificatif = signal<TypeJustificatif>('DIPLOME');
  protected readonly nomFichier = signal('');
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
        this.demandes.set(liste);
        this.etat.set('pret');
      },
      error: () => this.etat.set('erreur'),
    });
  }

  protected soumettre(): void {
    this.envoi.set(true);
    this.utilisateurService
      .deposerDemandePharmacien({
        numeroOrdre: this.numeroOrdre().trim(),
        diplome: this.diplome().trim(),
      })
      .subscribe({
        next: (demande) => {
          this.envoi.set(false);
          this.numeroOrdre.set('');
          this.diplome.set('');
          this.demandes.update((liste) => [demande, ...liste]);
          this.messages.succes('Demande déposée avec succès.');
        },
        error: () => this.envoi.set(false),
      });
  }

  protected selectionnerFichier(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    this.nomFichier.set(file ? file.name : '');
  }

  protected ajouterJustificatif(demandeId: number): void {
    const fichier = this.nomFichier().trim();
    if (!fichier) return;
    this.envoiJustificatif.set(true);
    this.utilisateurService
      .ajouterJustificatif(demandeId, {
        type: this.typeJustificatif(),
        nomFichier: fichier,
      })
      .subscribe({
        next: (justif) => {
          this.envoiJustificatif.set(false);
          this.nomFichier.set('');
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
