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
  protected readonly recherche = signal(false);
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
    this.pharmacieService.listerMesPharmacies().subscribe({
      next: (pharmacies) => {
        const pharmacie = pharmacies.find((p) => p.id === Number(id) && p.role === 'TITULAIRE');
        if (!pharmacie) {
          this.messages.erreur('Seul le titulaire peut modifier cette pharmacie.');
          void this.router.navigate(['/pharmacien/pharmacie']);
          return;
        }
        const { nom, numeroAutorisation, adresse, ville, latitude, longitude, telephone } = pharmacie;
        this.formulaire.set({ nom, numeroAutorisation, adresse, ville, latitude, longitude, telephone });
        this.etat.set('pret');
      },
      error: () => this.etat.set('erreur'),
    });
  }

  protected rempli(valeur: string | null): boolean {
    return !!valeur?.trim();
  }

  /** Nombre de champs obligatoires déjà remplis, sur 3. */
  protected remplis(): number {
    const f = this.formulaire();
    return [f.nom, f.numeroAutorisation, f.ville].filter((v) => this.rempli(v)).length;
  }

  protected localisee(): boolean {
    const { latitude, longitude } = this.formulaire();
    return latitude !== null && longitude !== null;
  }

  protected lieu(): string {
    const f = this.formulaire();
    return [f.adresse, f.ville].filter((v) => this.rempli(v)).join(', ');
  }

  protected localiser(): void {
    this.recherche.set(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        this.recherche.set(false);
        this.formulaire.update((f) => ({
          ...f, latitude: Number(coords.latitude.toFixed(6)), longitude: Number(coords.longitude.toFixed(6)),
        }));
      },
      () => {
        this.recherche.set(false);
        this.messages.erreur('Position indisponible. Autorisez la géolocalisation ou saisissez les coordonnées.');
      },
    );
  }

  /** Incline légèrement le formulaire vers la souris. Les angles sont lus par styles.css. */
  protected incliner(evenement: PointerEvent): void {
    if (evenement.pointerType !== 'mouse') return;
    const scene = evenement.currentTarget as HTMLElement;
    const cadre = scene.getBoundingClientRect();
    const x = (evenement.clientX - cadre.left) / cadre.width - 0.5;
    const y = (evenement.clientY - cadre.top) / cadre.height - 0.5;
    scene.style.setProperty('--ry', `${(x * 5).toFixed(2)}deg`);
    scene.style.setProperty('--rx', `${(y * -4).toFixed(2)}deg`);
  }

  protected redresser(evenement: PointerEvent): void {
    const scene = evenement.currentTarget as HTMLElement;
    scene.style.removeProperty('--rx');
    scene.style.removeProperty('--ry');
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
