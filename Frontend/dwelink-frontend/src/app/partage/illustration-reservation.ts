import { Component, input } from '@angular/core';
import { StatutReservation } from '../modeles/reservation.modele';

/** Dessin animé du statut d'une réservation ; ses couleurs sont celles du statut (--c et --c-texte). */
@Component({
  selector: 'app-illustration-reservation',
  template: `
    <svg viewBox="0 0 120 120" aria-hidden="true">
      <ellipse class="illu-ombre" cx="60" cy="111" rx="34" ry="5" />
      @switch (statut()) {
        @case ('EN_ATTENTE') {
          <g class="illu-cloche">
            <circle class="illu-fonce illu-battant" cx="60" cy="96" r="9" />
            <path class="illu-clair" d="M60 14a30 30 0 0 1 30 30c0 26 8 32 13 38H17c5-6 13-12 13-38a30 30 0 0 1 30-30z" />
            <path class="illu-reflet" d="M42 34c4-8 10-11 16-12" />
            <rect class="illu-fonce" x="12" y="80" width="96" height="11" rx="5.5" />
          </g>
          <path class="illu-trait illu-onde" d="M10 30c-5 8-5 18-2 26M110 30c5 8 5 18 2 26" />
        }
        @case ('CONFIRMEE') {
          <rect class="illu-fonce" x="32" y="8" width="56" height="102" rx="12" />
          <rect class="illu-blanc" x="38" y="18" width="44" height="80" rx="5" />
          <path class="illu-fonce" d="M43 28h13v13H43zM64 28h13v13H64zM43 49h13v13H43zM64 49h5v5h-5zM72 54h5v8h-5zM64 58h5v4h-5z" />
          <rect class="illu-clair illu-lecture" x="40" y="26" width="40" height="4" rx="2" />
          <rect class="illu-clair" x="43" y="72" width="34" height="16" rx="8" />
          <path class="illu-coche" d="M54 80l4 4 8-8" />
          <circle class="illu-clair illu-bulle" cx="16" cy="40" r="5" /><circle class="illu-clair illu-bulle illu-bulle-2" cx="104" cy="70" r="6" />
        }
        @case ('TERMINEE') {
          <g class="illu-sac">
            <path class="illu-trait illu-anse" d="M42 44c0-26 36-26 36 0" />
            <path class="illu-clair" d="M24 40h72l7 62a6 6 0 0 1-6 7H23a6 6 0 0 1-6-7z" />
            <path class="illu-pli" d="M24 40h72l2 14H22z" />
            <circle class="illu-blanc" cx="60" cy="78" r="19" />
            <path class="illu-fonce illu-croix" d="M55 66h10v7h7v10h-7v7H55v-7h-7V73h7z" />
          </g>
          <g class="illu-gelule"><rect class="illu-blanc" x="88" y="16" width="26" height="12" rx="6" /><path class="illu-fonce" d="M94 16h7v12h-7a6 6 0 0 1 0-12z" /></g>
          <circle class="illu-clair illu-bulle" cx="14" cy="26" r="4" />
        }
        @case ('EXPIREE') {
          <g class="illu-sablier">
            <path class="illu-blanc" d="M34 20h52c0 24-18 30-18 40s18 16 18 40H34c0-24 18-30 18-40S34 44 34 20z" />
            <path class="illu-clair" d="M42 38h36c-4 10-14 14-18 22-4-8-14-12-18-22zM40 98c2-14 14-18 20-22 6 4 18 8 20 22z" />
            <rect class="illu-fonce" x="26" y="12" width="68" height="10" rx="5" /><rect class="illu-fonce" x="26" y="98" width="68" height="10" rx="5" />
          </g>
        }
        @default {
          <g class="illu-feuille">
            <rect class="illu-blanc" x="28" y="14" width="58" height="84" rx="9" />
            <path class="illu-lignes" d="M40 34h34M40 48h34M40 62h20" />
          </g>
          <g class="illu-tampon"><circle class="illu-clair" cx="82" cy="84" r="20" /><path class="illu-coche" d="M75 77l14 14M89 77L75 91" /></g>
        }
      }
    </svg>
  `,
  host: { class: 'illu' },
})
export class IllustrationReservation {
  readonly statut = input.required<StatutReservation>();
}
