import { Injectable, signal } from '@angular/core';
 
export type Theme = 'light' | 'dark';
 
const CLE = 'dwelink-theme';
 
/** Mode clair ou sombre, gardé dans le navigateur pour les prochaines visites. */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  readonly theme = signal<Theme>(localStorage.getItem(CLE) === 'dark' ? 'dark' : 'light');
 
  constructor() {
    this.appliquer();
  }
 
  basculer(): void {
    this.theme.update((t) => (t === 'dark' ? 'light' : 'dark'));
    localStorage.setItem(CLE, this.theme());
    this.appliquer();
  }
 
  /** Les couleurs sombres sont choisies dans styles.css à partir de cet attribut. */
  private appliquer(): void {
    document.documentElement.dataset['theme'] = this.theme();
  }
}
 