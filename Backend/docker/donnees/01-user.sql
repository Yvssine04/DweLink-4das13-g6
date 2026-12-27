-- Données de test de user-service (utilisateur_db).
-- Chargé par le service donnees-test du docker-compose, seulement si la base est vide.
-- ATTENTION : le TRUNCATE efface toutes les données. Les ids sont utilisés par 02-pharmacy.sql,
-- 07-notification.js et le realm Keycloak (attribut utilisateurId).

TRUNCATE justificatif_demande, demande_pharmacien, profil_utilisateur RESTART IDENTITY CASCADE;

-- Mot de passe de tous les comptes : Test1234! (hash BCrypt)
INSERT INTO profil_utilisateur
  (id, email, mot_de_passe, prenom, nom, telephone, role, statut, langue, rayon_recherche_km, date_creation)
VALUES
(1, 'admin@dwelink.tn', '$2a$10$dHQGunl/XBTiTDDlXfWiZ.zMC4PWJLZOqJHBUHSxNzSZ2P0iePzcy', 'Admin', 'DweLink', '+216 71 100 001', 'ADMINISTRATEUR', 'ACTIF', 'fr', 10, NOW() - INTERVAL '90 days'),
(2, 'sami.trabelsi@dwelink.tn', '$2a$10$dHQGunl/XBTiTDDlXfWiZ.zMC4PWJLZOqJHBUHSxNzSZ2P0iePzcy', 'Sami', 'Trabelsi', '+216 20 100 002', 'PHARMACIEN', 'ACTIF', 'fr', 10, NOW() - INTERVAL '75 days'),
(3, 'leila.bensalah@dwelink.tn', '$2a$10$dHQGunl/XBTiTDDlXfWiZ.zMC4PWJLZOqJHBUHSxNzSZ2P0iePzcy', 'Leila', 'Ben Salah', '+216 22 100 003', 'PHARMACIEN', 'ACTIF', 'fr', 15, NOW() - INTERVAL '70 days'),
(4, 'karim.mansour@dwelink.tn', '$2a$10$dHQGunl/XBTiTDDlXfWiZ.zMC4PWJLZOqJHBUHSxNzSZ2P0iePzcy', 'Karim', 'Mansour', '+216 24 100 004', 'PHARMACIEN', 'ACTIF', 'fr', 10, NOW() - INTERVAL '62 days'),
(5, 'nour.gharbi@dwelink.tn', '$2a$10$dHQGunl/XBTiTDDlXfWiZ.zMC4PWJLZOqJHBUHSxNzSZ2P0iePzcy', 'Nour', 'Gharbi', '+216 26 100 005', 'PHARMACIEN', 'EN_ATTENTE_VALIDATION', 'fr', 10, NOW() - INTERVAL '3 days'),
(6, 'amira.haddad@gmail.com', '$2a$10$dHQGunl/XBTiTDDlXfWiZ.zMC4PWJLZOqJHBUHSxNzSZ2P0iePzcy', 'Amira', 'Haddad', '+216 50 100 006', 'PATIENT', 'ACTIF', 'fr', 10, NOW() - INTERVAL '48 days'),
(7, 'youssef.jlassi@gmail.com', '$2a$10$dHQGunl/XBTiTDDlXfWiZ.zMC4PWJLZOqJHBUHSxNzSZ2P0iePzcy', 'Youssef', 'Jlassi', '+216 52 100 007', 'PATIENT', 'ACTIF', 'fr', 5, NOW() - INTERVAL '40 days'),
(8, 'ines.khelifi@gmail.com', '$2a$10$dHQGunl/XBTiTDDlXfWiZ.zMC4PWJLZOqJHBUHSxNzSZ2P0iePzcy', 'Ines', 'Khelifi', '+216 54 100 008', 'PATIENT', 'ACTIF', 'ar', 20, NOW() - INTERVAL '33 days'),
(9, 'omar.bouzid@gmail.com', '$2a$10$dHQGunl/XBTiTDDlXfWiZ.zMC4PWJLZOqJHBUHSxNzSZ2P0iePzcy', 'Omar', 'Bouzid', '+216 98 100 009', 'PATIENT', 'SUSPENDU', 'fr', 10, NOW() - INTERVAL '27 days'),
(10, 'salma.chaabane@gmail.com', '$2a$10$dHQGunl/XBTiTDDlXfWiZ.zMC4PWJLZOqJHBUHSxNzSZ2P0iePzcy', 'Salma', 'Chaabane', '+216 99 100 010', 'PATIENT', 'ACTIF', 'fr', 10, NOW() - INTERVAL '12 days'),
(11, 'karim.donateur@gmail.com', NULL, 'Karim', 'Donateur', '+216 55 100 011', 'DONATEUR', 'ACTIF', 'fr', 10, NOW() - INTERVAL '10 days');

-- Demandes pour devenir pharmacien : 2, 3 et 4 approuvées, 5 à traiter, 9 refusée
INSERT INTO demande_pharmacien
  (id, utilisateur_id, diplome, universite, annee_obtention, numero_cin, annees_experience, statut, date_depot, date_decision, examinee_par, commentaire_decision)
VALUES
(1, 2, 'Doctorat en pharmacie', 'Faculté de Pharmacie de Monastir', 2014, '09112233', 10, 'APPROUVEE', NOW() - INTERVAL '74 days', NOW() - INTERVAL '72 days', 1, 'Dossier complet.'),
(2, 3, 'Doctorat en pharmacie', 'Faculté de Pharmacie de Monastir', 2017, '09223344', 7,  'APPROUVEE', NOW() - INTERVAL '69 days', NOW() - INTERVAL '67 days', 1, 'Dossier complet.'),
(3, 4, 'Doctorat en pharmacie', 'Faculté de Pharmacie de Monastir', 2019, '09334455', 5,  'APPROUVEE', NOW() - INTERVAL '61 days', NOW() - INTERVAL '58 days', 1, 'Dossier complet.'),
(4, 5, 'Doctorat en pharmacie', 'Faculté de Pharmacie de Monastir', 2024, '09445566', 1,  'DEPOSEE',   NOW() - INTERVAL '2 days',  NULL,                       NULL, NULL),
(5, 9, 'Diplôme non reconnu',   'Université inconnue',              2020, '09556677', 0,  'REFUSEE',   NOW() - INTERVAL '26 days', NOW() - INTERVAL '24 days', 1, 'Diplôme non reconnu.');

INSERT INTO justificatif_demande (id, demande_id, type, nom_fichier, date_ajout) VALUES
(1, 1, 'DIPLOME',        'diplome-sami-trabelsi.pdf',      NOW() - INTERVAL '74 days'),
(2, 1, 'CARTE_ORDRE',    'carte-ordre-sami-trabelsi.pdf',  NOW() - INTERVAL '74 days'),
(3, 2, 'DIPLOME',        'diplome-leila-bensalah.pdf',     NOW() - INTERVAL '69 days'),
(4, 2, 'CARTE_ORDRE',    'carte-ordre-leila-bensalah.pdf', NOW() - INTERVAL '69 days'),
(5, 3, 'DIPLOME',        'diplome-karim-mansour.pdf',      NOW() - INTERVAL '61 days'),
(6, 3, 'PIECE_IDENTITE', 'cin-karim-mansour.pdf',          NOW() - INTERVAL '61 days'),
(7, 4, 'DIPLOME',        'diplome-nour-gharbi.pdf',        NOW() - INTERVAL '2 days'),
(8, 4, 'PIECE_IDENTITE', 'cin-nour-gharbi.pdf',            NOW() - INTERVAL '2 days'),
(9, 5, 'DIPLOME',        'diplome-omar-bouzid.pdf',        NOW() - INTERVAL '26 days');

-- Les ids sont fixés ci-dessus : les prochains ids automatiques doivent commencer après
SELECT setval(pg_get_serial_sequence('profil_utilisateur', 'id'), (SELECT MAX(id) FROM profil_utilisateur));
SELECT setval(pg_get_serial_sequence('demande_pharmacien', 'id'), (SELECT MAX(id) FROM demande_pharmacien));
SELECT setval(pg_get_serial_sequence('justificatif_demande', 'id'), (SELECT MAX(id) FROM justificatif_demande));
