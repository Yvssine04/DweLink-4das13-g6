import { Routes } from '@angular/router';
import { connexionGarde } from './securite/connexion.garde';

const connecte = [connexionGarde()];
const donateur = [connexionGarde('DONATEUR')];
const pharmacien = [connexionGarde('PHARMACIEN')];
const admin = [connexionGarde('ADMIN')];

export const routes: Routes = [
  // Pages publiques
  { path: '', title: 'DweLink', loadComponent: () => import('./pages/general/accueil').then((m) => m.Accueil) },
  { path: 'connexion', title: 'Connexion | DweLink', loadComponent: () => import('./pages/general/connexion').then((m) => m.Connexion) },
  { path: 'inscription', title: 'Inscription | DweLink', loadComponent: () => import('./pages/general/inscription').then((m) => m.Inscription) },
  { path: 'acces-refuse', title: 'Accès refusé | DweLink', loadComponent: () => import('./pages/general/acces-refuse').then((m) => m.AccesRefuse) },

  // Utilisateur connecté
  { path: 'mon-profil', title: 'Mon profil | DweLink', canActivate: connecte, loadComponent: () => import('./pages/general/mon-profil').then((m) => m.MonProfil) },
  { path: 'demande-pharmacien', title: 'Devenir pharmacien | DweLink', canActivate: connecte, loadComponent: () => import('./pages/general/demande-pharmacien').then((m) => m.DemandePharmacien) },

  { path: 'pharmacies', title: 'Pharmacies | DweLink', canActivate: connecte, loadComponent: () => import('./pages/pharmacies/liste-pharmacies').then((m) => m.ListePharmacies) },
  { path: 'pharmacies/proches', title: 'Pharmacies proches | DweLink', canActivate: connecte, loadComponent: () => import('./pages/pharmacies/pharmacies-proches').then((m) => m.PharmaciesProches) },
  { path: 'pharmacies/:id', title: 'Pharmacie | DweLink', canActivate: connecte, loadComponent: () => import('./pages/pharmacies/detail-pharmacie').then((m) => m.DetailPharmacie) },

  { path: 'medicaments', title: 'Médicaments | DweLink', canActivate: connecte, loadComponent: () => import('./pages/catalogue/liste-medicaments').then((m) => m.ListeMedicaments) },
  { path: 'medicaments/:id', title: 'Médicament | DweLink', canActivate: connecte, loadComponent: () => import('./pages/catalogue/detail-medicament').then((m) => m.DetailMedicament) },
  { path: 'principes-actifs', title: 'Principes actifs | DweLink', canActivate: connecte, loadComponent: () => import('./pages/catalogue/principes-actifs').then((m) => m.PrincipesActifs) },
  { path: 'disponibilite', title: 'Disponibilité | DweLink', canActivate: connecte, loadComponent: () => import('./pages/stock/disponibilite').then((m) => m.RechercheDisponibilite) },

  { path: 'reservations', title: 'Mes réservations | DweLink', canActivate: connecte, loadComponent: () => import('./pages/reservations/mes-reservations').then((m) => m.MesReservations) },
  { path: 'reservations/nouvelle', title: 'Réserver | DweLink', canActivate: connecte, loadComponent: () => import('./pages/reservations/nouvelle-reservation').then((m) => m.NouvelleReservation) },
  { path: 'reservations/:id', title: 'Réservation | DweLink', canActivate: connecte, loadComponent: () => import('./pages/reservations/detail-reservation').then((m) => m.DetailReservation) },

  { path: 'dons', title: 'Mes dons | DweLink', canActivate: donateur, loadComponent: () => import('./pages/dons/mes-dons').then((m) => m.MesDons) },
  { path: 'dons/nouveau', title: 'Proposer un don | DweLink', canActivate: donateur, loadComponent: () => import('./pages/dons/formulaire-don').then((m) => m.FormulaireDon) },
  { path: 'dons/:id', title: 'Don | DweLink', canActivate: connecte, loadComponent: () => import('./pages/dons/detail-don').then((m) => m.DetailDon) },

  { path: 'notifications', title: 'Notifications | DweLink', canActivate: connecte, loadComponent: () => import('./pages/notifications/liste-notifications').then((m) => m.ListeNotifications) },
  { path: 'notifications/preferences', title: 'Préférences | DweLink', canActivate: connecte, loadComponent: () => import('./pages/notifications/preferences').then((m) => m.Preferences) },

  // Espace pharmacien
  {
    path: 'pharmacien',
    canActivate: pharmacien,
    loadComponent: () => import('./pages/pharmacies/espace-pharmacien').then((m) => m.EspacePharmacien),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'pharmacie' },
      { path: 'pharmacie', title: 'Mes pharmacies | DweLink', loadComponent: () => import('./pages/pharmacies/ma-pharmacie').then((m) => m.MaPharmacie) },
      { path: 'pharmacies/nouvelle', title: 'Créer une pharmacie | DweLink', loadComponent: () => import('./pages/pharmacies/formulaire-pharmacie').then((m) => m.FormulairePharmacie) },
      { path: 'pharmacies/:id/modifier', title: 'Modifier la pharmacie | DweLink', loadComponent: () => import('./pages/pharmacies/formulaire-pharmacie').then((m) => m.FormulairePharmacie) },
      { path: 'stock', title: 'Stock | DweLink', loadComponent: () => import('./pages/stock/liste-stock').then((m) => m.ListeStock) },
      { path: 'stock/:id', title: 'Article en stock | DweLink', loadComponent: () => import('./pages/stock/detail-article').then((m) => m.DetailArticle) },
      { path: 'reservations', title: 'Réservations reçues | DweLink', loadComponent: () => import('./pages/reservations/reservations-pharmacie').then((m) => m.ReservationsPharmacie) },
      { path: 'dons', title: 'Dons proposés | DweLink', loadComponent: () => import('./pages/dons/gestion-dons').then((m) => m.GestionDons) },
    ],
  },

  // Administration
  {
    path: 'admin',
    canActivate: admin,
    loadComponent: () => import('./pages/admin/espace-admin').then((m) => m.EspaceAdmin),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'tableau-de-bord' },
      { path: 'tableau-de-bord', title: 'Tableau de bord | DweLink', loadComponent: () => import('./pages/admin/tableau-de-bord').then((m) => m.TableauDeBord) },
      { path: 'pharmacies', title: 'Gérer les pharmacies | DweLink', loadComponent: () => import('./pages/admin/validation-pharmacies').then((m) => m.ValidationPharmacies) },
      { path: 'demandes-pharmacien', title: 'Demandes pharmacien | DweLink', loadComponent: () => import('./pages/admin/demandes-pharmacien').then((m) => m.DemandesPharmacien) },
      { path: 'utilisateurs', title: 'Utilisateurs | DweLink', loadComponent: () => import('./pages/admin/utilisateurs').then((m) => m.UtilisateursAdmin) },
      { path: 'medicaments', pathMatch: 'full', redirectTo: 'medicaments/nouveau' },
      { path: 'medicaments/nouveau', title: 'Ajouter un médicament | DweLink', loadComponent: () => import('./pages/catalogue/formulaire-medicament').then((m) => m.FormulaireMedicament) },
      { path: 'medicaments/:id/modifier', title: 'Modifier le médicament | DweLink', loadComponent: () => import('./pages/catalogue/formulaire-medicament').then((m) => m.FormulaireMedicament) },
      { path: 'notifications', title: 'Envoyer une notification | DweLink', loadComponent: () => import('./pages/admin/creation-notification').then((m) => m.CreationNotification) },
    ],
  },

  { path: '**', title: 'Page introuvable | DweLink', loadComponent: () => import('./pages/general/page-introuvable').then((m) => m.PageIntrouvable) },
];
