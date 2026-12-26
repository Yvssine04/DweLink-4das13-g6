import { Component, input } from '@angular/core';

/** Tenue du personnage : elle dépend du rôle de l'utilisateur. */
export type Tenue = 'pharmacien' | 'patient' | 'donateur' | 'administrateur';

interface Modele {
  peau: string;
  ombre: string;
  cheveux: string;
  coiffure: 'court' | 'long' | 'voile' | 'chignon' | 'boucle';
  barbe?: boolean;
  lunettes?: boolean;
}

/** Personnages au choix. L'ordre compte : le numéro choisi est gardé dans le navigateur. */
export const MODELES: readonly Modele[] = [
  { peau: '#f3c9a5', ombre: '#e2ae86', cheveux: '#4a3428', coiffure: 'court' },
  { peau: '#f6d2b3', ombre: '#e6b792', cheveux: '#3a2a26', coiffure: 'long' },
  { peau: '#efc19b', ombre: '#dda67c', cheveux: '#7f9fc9', coiffure: 'voile' },
  { peau: '#c98f66', ombre: '#b27a52', cheveux: '#241c1c', coiffure: 'boucle', barbe: true },
  { peau: '#f3c9a5', ombre: '#e2ae86', cheveux: '#a4623a', coiffure: 'chignon', lunettes: true },
  { peau: '#eec4a2', ombre: '#dcab85', cheveux: '#b9c0c8', coiffure: 'court', barbe: true, lunettes: true },
];

/** Portrait dessiné de l'utilisateur, avec une tenue par rôle (blouse blanche pour le pharmacien). */
@Component({
  selector: 'app-personnage',
  host: { class: 'personnage', 'aria-hidden': 'true' },
  template: `
    @let m = modele();
    <svg [attr.viewBox]="portrait() ? '32 26 176 176' : '0 12 240 228'" xmlns="http://www.w3.org/2000/svg">
      <!-- Cheveux derrière la tête -->
      @switch (m.coiffure) {
        @case ('long') { <path [attr.fill]="m.cheveux" d="M72 100c0-36 20-58 48-58s48 22 48 58c0 26 2 48 10 66-16 12-100 12-116 0 8-18 10-40 10-66z" /> }
        @case ('chignon') { <circle [attr.fill]="m.cheveux" cx="120" cy="40" r="19" /> }
        @case ('voile') { <path [attr.fill]="m.cheveux" d="M66 106c0-42 22-68 54-68s54 26 54 68c0 28 4 48 14 70H52c10-22 14-42 14-70z" /> }
      }

      <!-- Corps -->
      <path [attr.fill]="couleur()" d="M18 244c0-46 22-66 62-75l22-6h36l22 6c40 9 62 29 62 75z" />
      <path [attr.fill]="m.ombre" d="M103 138h34v28c0 11-34 11-34 0z" />

      @switch (tenue()) {
        @case ('pharmacien') {
          <path fill="#5fae98" d="M94 165l26 34 26-34 8 3v76H86v-76z" />
          <path [attr.fill]="m.ombre" d="M103 160h34l-17 24z" />
          <path fill="#fff" d="M18 244c0-46 22-66 62-75l13-4 22 79zM222 244c0-46-22-66-62-75l-13-4-22 79z" />
          <path fill="#e3ebf1" d="M93 165l-17 8 7 22-10 6 42 43zM147 165l17 8-7 22 10 6-42 43z" />
          <path fill="none" stroke="#cfdbe4" stroke-width="2" stroke-linecap="round" d="M52 214v30M188 214v30" />
          <rect x="158" y="206" width="32" height="26" rx="5" fill="#fff" stroke="#cfdbe4" stroke-width="2" />
          <path fill="#3f9b7f" d="M171 211h6v5h5v6h-5v5h-6v-5h-5v-6h5z" />
          <path stroke="#3b7fb0" stroke-width="4" stroke-linecap="round" d="M60 204v14" />
          <path stroke="#e08a5b" stroke-width="4" stroke-linecap="round" d="M68 204v14" />
          <path fill="#fff" stroke="#cfdbe4" stroke-width="2" d="M52 214h26v20q-13 7-26 0z" />
        }
        @case ('administrateur') {
          <path fill="#fff" d="M96 164l24 40 24-40z" />
          <path [attr.fill]="m.ombre" d="M103 158h34l-17 22z" />
          <path fill="#4f8fc0" d="M114 184h12l5 44-11 14-11-14z" />
          <path fill="#24405c" d="M94 165l-18 8 8 20-8 7 40 44zM146 165l18 8-8 20 8 7-40 44z" />
        }
        @case ('donateur') {
          <path fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="6" d="M98 167q22 22 44 0" />
          <path fill="#fff" d="M120 232c-18-12-22-20-17-27 5-6 13-4 17 3 4-7 12-9 17-3 5 7 1 15-17 27z" />
        }
        @default {
          <path fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="6" d="M98 167q22 22 44 0" />
          <path fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="7" d="M30 208q90 26 180 0M22 228q98 28 196 0" />
        }
      }
      @if (m.coiffure === 'voile') {
        <path [attr.fill]="m.cheveux" d="M78 128c6 26 22 34 42 34s36-8 42-34c10 16 12 34 4 46-26 20-66 20-92 0-8-12-6-30 4-46z" />
        <path fill="none" stroke="#000" stroke-opacity=".12" stroke-width="3" stroke-linecap="round" d="M84 164q36 22 74-6M92 176q30 10 56-6" />
      }

      <g class="personnage-tete">
        <!-- Visage -->
        @if (m.coiffure !== 'voile') {
          <circle [attr.fill]="m.ombre" cx="79" cy="106" r="9" /><circle [attr.fill]="m.ombre" cx="161" cy="106" r="9" />
        }
        <path [attr.fill]="m.peau" d="M80 94c0-30 16-46 40-46s40 16 40 46v14c0 27-18 44-40 44s-40-17-40-44z" />
        <circle cx="94" cy="121" r="7.5" fill="#ec8f7d" opacity=".32" /><circle cx="146" cy="121" r="7.5" fill="#ec8f7d" opacity=".32" />
        @if (m.barbe) {
          <path [attr.fill]="m.cheveux" d="M80 104c4 14 12 18 22 16q18-7 36 0c10 2 18-2 22-16v6c0 28-18 45-40 45s-40-17-40-45z" />
        }
        <path fill="none" stroke="#2d2a32" stroke-opacity=".75" stroke-width="3.2" stroke-linecap="round" d="M97 92q7-5 14-1M129 91q7-4 14 1" />
        <g class="personnage-yeux" fill="#2d2a32">
          <ellipse cx="104" cy="104" rx="4.2" ry="5" /><ellipse cx="136" cy="104" rx="4.2" ry="5" />
          <circle cx="105.6" cy="102.2" r="1.4" fill="#fff" /><circle cx="137.6" cy="102.2" r="1.4" fill="#fff" />
        </g>
        <path fill="none" [attr.stroke]="m.ombre" stroke-width="3" stroke-linecap="round" d="M120 107q4 7-1 9" />
        <path fill="#fff" stroke="#a8504a" stroke-width="2.4" stroke-linejoin="round" d="M108 127q12 4 24 0-3 11-12 11t-12-11z" />
        @if (m.lunettes) {
          <g fill="#fff" fill-opacity=".18" stroke="#36485a" stroke-width="3">
            <circle cx="104" cy="104" r="12.5" /><circle cx="136" cy="104" r="12.5" /><path fill="none" d="M116.500 102q3.500-2.500 7 0M91.500 102l-10-3M148.500 102l10-3" />
          </g>
        }

        <!-- Cheveux devant -->
        @switch (m.coiffure) {
          @case ('court') { <path [attr.fill]="m.cheveux" d="M76 98c-6-36 14-58 46-58 30 0 48 20 42 58-6-6-8-16-10-24-16 4-38 4-54-6-8 8-16 16-24 30z" /> }
          @case ('long') { <path [attr.fill]="m.cheveux" d="M74 104c-2-40 16-62 46-62s48 22 46 62c-8-8-14-20-18-34-18 12-40 14-60 10-6 8-10 14-14 24z" /> }
          @case ('chignon') { <path [attr.fill]="m.cheveux" d="M76 100c-4-36 14-56 44-56s48 20 44 56c-6-16-18-28-44-30-26 2-38 14-44 30z" /> }
          @case ('boucle') {
            <g [attr.fill]="m.cheveux"><circle cx="82" cy="80" r="13" /><circle cx="90" cy="61" r="15" /><circle cx="109" cy="49" r="15" /><circle cx="131" cy="49" r="15" /><circle cx="150" cy="61" r="15" /><circle cx="158" cy="80" r="13" /><path d="M84 74c10-24 62-24 72 0-22-7-50-7-72 0z" /></g>
          }
          @case ('voile') {
            <path [attr.fill]="m.cheveux" fill-rule="evenodd" d="M120 36c-34 0-54 26-54 68 0 34 20 60 54 60s54-26 54-60c0-42-20-68-54-68zm0 24c22 0 35 14 35 38v10c0 24-15 39-35 39s-35-15-35-39V98c0-24 13-38 35-38z" />
            <path fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="3" stroke-linecap="round" d="M80 84c5-20 18-32 40-33" />
          }
        }
      </g>
    </svg>
  `,
})
export class Personnage {
  readonly tenue = input.required<Tenue>();
  readonly modele = input(MODELES[0], { transform: (numero: number) => MODELES[numero] ?? MODELES[0] });
  /** Cadre serré sur le visage, pour les petites pastilles rondes. */
  readonly portrait = input(false);

  protected couleur(): string {
    return { pharmacien: '#fff', patient: '#6f9fce', donateur: '#d98a8a', administrateur: '#2f5273' }[this.tenue()];
  }
}
