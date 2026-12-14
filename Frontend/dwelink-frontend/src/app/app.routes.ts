import { Routes } from '@angular/router';
import { connexionGarde } from './securite/connexion.garde';

const connecte = [connexionGarde()];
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

  { path: 'dons', title: 'Mes dons | DweLink', canActivate: connecte, loadComponent: () => import('./pages/dons/mes-dons').then((m) => m.MesDons) },
  { path: 'dons/nouveau', title: 'Proposer un don | DweLink', canActivate: connecte, loadComponent: () => import('./pages/dons/formulaire-don').then((m) => m.FormulaireDon) },
  { path: 'dons/:id', title: 'Don | DweLink', canActivate: connecte, loadComponent: () => import('./pages/dons/detail-don').then((m) => m.DetailDon) },
  { path: 'dons/:id/modifier', title: 'Modifier le don | DweLink', canActivate: connecte, loadComponent: () => import('./pages/dons/formulaire-don').then((m) => m.FormulaireDon) },

  { path: 'notifications', title: 'Notifications | DweLink', canActivate: connecte, loadComponent: () => import('./pages/notifications/liste-notifications').then((m) => m.ListeNotifications) },
  { path: 'notifications/preferences', title: 'Préférences | DweLink', canActivate: connecte, loadComponent: () => import('./pages/notifications/preferences').then((m) => m.Preferences) },

  // Espace pharmacien
  { path: 'pharmacien/pharmacie', title: 'Mes pharmacies | DweLink', canActivate: pharmacien, loadComponent: () => import('./pages/pharmacies/ma-pharmacie').then((m) => m.MaPharmacie) },
  { path: 'pharmacien/pharmacies/nouvelle', title: 'Créer une pharmacie | DweLink', canActivate: pharmacien, loadComponent: () => import('./pages/pharmacies/formulaire-pharmacie').then((m) => m.FormulairePharmacie) },
  { path: 'pharmacien/pharmacies/:id/modifier', title: 'Modifier la pharmacie | DweLink', canActivate: pharmacien, loadComponent: () => import('./pages/pharmacies/formulaire-pharmacie').then((m) => m.FormulairePharmacie) },
  { path: 'pharmacien/stock', title: 'Stock | DweLink', canActivate: pharmacien, loadComponent: () => import('./pages/stock/liste-stock').then((m) => m.ListeStock) },
  { path: 'pharmacien/stock/:id', title: 'Article en stock | DweLink', canActivate: pharmacien, loadComponent: () => import('./pages/stock/detail-article').then((m) => m.DetailArticle) },
  { path: 'pharmacien/reservations', title: 'Réservations reçues | DweLink', canActivate: pharmacien, loadComponent: () => import('./pages/reservations/reservations-pharmacie').then((m) => m.ReservationsPharmacie) },
  { path: 'pharmacien/dons', title: 'Dons proposés | DweLink', canActivate: pharmacien, loadComponent: () => import('./pages/dons/gestion-dons').then((m) => m.GestionDons) },
  { path: 'pharmacien/controles', title: 'Contrôles des dons | DweLink', canActivate: pharmacien, loadComponent: () => import('./pages/dons/liste-controles').then((m) => m.ListeControles) },
  { path: 'pharmacien/controles/nouveau', title: 'Nouveau contrôle | DweLink', canActivate: pharmacien, loadComponent: () => import('./pages/dons/formulaire-controle').then((m) => m.FormulaireControle) },
  { path: 'pharmacien/controles/:id/modifier', title: 'Modifier le contrôle | DweLink', canActivate: pharmacien, loadComponent: () => import('./pages/dons/formulaire-controle').then((m) => m.FormulaireControle) },
  { path: 'pharmacien/remises', title: 'Remises solidaires | DweLink', canActivate: pharmacien, loadComponent: () => import('./pages/dons/liste-remises').then((m) => m.ListeRemises) },
  { path: 'pharmacien/remises/nouvelle', title: 'Nouvelle remise | DweLink', canActivate: pharmacien, loadComponent: () => import('./pages/dons/formulaire-remise').then((m) => m.FormulaireRemise) },
  { path: 'pharmacien/remises/:id/modifier', title: 'Modifier la remise | DweLink', canActivate: pharmacien, loadComponent: () => import('./pages/dons/formulaire-remise').then((m) => m.FormulaireRemise) },

  // Administration
  { path: 'admin/tableau-de-bord', title: 'Tableau de bord | DweLink', canActivate: admin, loadComponent: () => import('./pages/admin/tableau-de-bord').then((m) => m.TableauDeBord) },
  { path: 'admin/pharmacies', title: 'Gérer les pharmacies | DweLink', canActivate: admin, loadComponent: () => import('./pages/admin/validation-pharmacies').then((m) => m.ValidationPharmacies) },
  { path: 'admin/medicaments/nouveau', title: 'Ajouter un médicament | DweLink', canActivate: admin, loadComponent: () => import('./pages/catalogue/formulaire-medicament').then((m) => m.FormulaireMedicament) },
  { path: 'admin/medicaments/:id/modifier', title: 'Modifier le médicament | DweLink', canActivate: admin, loadComponent: () => import('./pages/catalogue/formulaire-medicament').then((m) => m.FormulaireMedicament) },
  { path: 'admin/notifications', title: 'Envoyer une notification | DweLink', canActivate: admin, loadComponent: () => import('./pages/admin/creation-notification').then((m) => m.CreationNotification) },

  { path: '**', title: 'Page introuvable | DweLink', loadComponent: () => import('./pages/general/page-introuvable').then((m) => m.PageIntrouvable) },
];
