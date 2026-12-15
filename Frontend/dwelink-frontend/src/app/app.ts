import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Entete } from './partage/entete';
import { Messages } from './partage/messages';
import { PiedPage } from './partage/pied-page';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Entete, PiedPage, Messages],
  template: `
    <app-entete />
    <main class="contenu"><router-outlet /></main>
    <app-pied-page />
    <app-messages />
  `,
})
export class App {}
