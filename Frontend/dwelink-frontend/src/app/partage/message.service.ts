import { Injectable, signal } from '@angular/core';

export interface Message {
  id: number;
  type: 'succes' | 'erreur';
  texte: string;
}

/** Messages de succès et d'erreur affichés en bas de l'écran. */
@Injectable({ providedIn: 'root' })
export class MessageService {
  private prochainId = 1;
  readonly messages = signal<Message[]>([]);

  succes(texte: string): void {
    this.ajouter('succes', texte, 4000);
  }

  erreur(texte: string): void {
    this.ajouter('erreur', texte, 9000);
  }

  fermer(id: number): void {
    this.messages.update((liste) => liste.filter((m) => m.id !== id));
  }

  private ajouter(type: Message['type'], texte: string, dureeMs: number): void {
    // Plusieurs appels d'une même page peuvent échouer pour la même raison : un seul message suffit.
    if (this.messages().some((m) => m.texte === texte)) return;
    const id = this.prochainId++;
    this.messages.update((liste) => [...liste, { id, type, texte }]);
    setTimeout(() => this.fermer(id), dureeMs);
  }
}
