import { Component, OnInit, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { PharmacieRequete } from '../../modeles/pharmacie.modele';
import { Etat, EtatListe } from '../../partage/etat-liste';
import { MessageService } from '../../partage/message.service';
import { PharmacieCouranteService } from '../../partage/pharmacie-courante.service';
import { PharmacieService } from '../../services/pharmacie.service';

/** Création (sans identifiant dans l'URL) ou modification d'une pharmacie. */
@Component({
  selector: 'app-formulaire-pharmacie',
  imports: [FormsModule, RouterLink, EtatListe],
  templateUrl: './formulaire-pharmacie.html',
})
export class FormulairePharmacie implements OnInit {
  private readonly pharmacieService = inject(PharmacieService);
  private readonly courante = inject(PharmacieCouranteService);
  private readonly messages = inject(MessageService);
  private readonly router = inject(Router);

  readonly id = input<string>();

  protected readonly etat = signal<Etat>('pret');
  protected readonly envoi = signal(false);
  protected readonly formulaire = signal<PharmacieRequete>({
    nom: '', numeroAutorisation: '', adresse: '', ville: '', latitude: null, longitude: null, telephone: '',
  });

  ngOnInit(): void {
    this.charger();
  }

  protected charger(): void {
    const id = this.id();
    if (!id) return;
    this.etat.set('chargement');
    this.pharmacieService.trouver(Number(id)).subscribe({
      next: ({ id: _id, statut: _statut, ...champs }) => {
        this.formulaire.set(champs);
        this.etat.set('pret');
      },
      error: () => this.etat.set('erreur'),
    });
  }

  protected enregistrer(): void {
    const f = this.formulaire();
    const requete: PharmacieRequete = { ...f, adresse: f.adresse || null, telephone: f.telephone || null };
    const id = this.id();
    this.envoi.set(true);
    const appel = id ? this.pharmacieService.modifier(Number(id), requete) : this.pharmacieService.creer(requete);
    appel.subscribe({
      next: (pharmacie) => {
        this.courante.choisir(pharmacie.id);
        this.messages.succes(
          id ? 'Pharmacie modifiée.' : `Pharmacie n° ${pharmacie.id} créée. Un administrateur doit la valider.`,
        );
        void this.router.navigate(['/pharmacien/pharmacie']);
      },
      error: () => this.envoi.set(false),
    });
  }
}
