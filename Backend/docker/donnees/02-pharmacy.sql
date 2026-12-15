-- Données de test de pharmacy-service (pharmacie_db).
-- Chargé par le service donnees-test du docker-compose, seulement si la base est vide.
-- ATTENTION : le TRUNCATE efface toutes les données. Les utilisateur_id viennent de 01-user.sql.

TRUNCATE garde, horaire, membre_pharmacie, pharmacie RESTART IDENTITY CASCADE;

INSERT INTO pharmacie (id, nom, numero_autorisation, adresse, ville, latitude, longitude, telephone, statut) VALUES
(1, 'Pharmacie Bourguiba',   'AUT-TUN-1001', '45 avenue Habib Bourguiba, Tunis',       'Tunis',    36.8000, 10.1815, '+216 71 200 001', 'VALIDEE'),
(2, 'Pharmacie Ennasr',      'AUT-ARI-1002', '18 avenue Hédi Nouira, Ennasr 2',        'Ariana',   36.8570, 10.1650, '+216 71 200 002', 'VALIDEE'),
(3, 'Pharmacie Marsa Plage', 'AUT-MAR-1003', '7 avenue Habib Bourguiba, La Marsa',     'La Marsa', 36.8782, 10.3247, '+216 71 200 003', 'VALIDEE'),
(4, 'Pharmacie Boujaafar',   'AUT-SOU-1004', '22 boulevard Hédi Chaker, Sousse',       'Sousse',   35.8330, 10.6390, '+216 73 200 004', 'EN_ATTENTE'),
(5, 'Pharmacie Bab Diwan',   'AUT-SFA-1005', '3 avenue Ali Belhouane, Sfax',           'Sfax',     34.7335, 10.7620, '+216 74 200 005', 'SUSPENDUE');

-- Titulaires : 1 et 5 Sami (2), 2 et 4 Leila (3), 3 Karim (4)
INSERT INTO membre_pharmacie (id, utilisateur_id, role, statut, pharmacie_id) VALUES
(1, 2, 'TITULAIRE', 'ACTIF',      1),
(2, 3, 'TITULAIRE', 'ACTIF',      2),
(3, 4, 'TITULAIRE', 'ACTIF',      3),
(4, 3, 'TITULAIRE', 'ACTIF',      4),
(5, 2, 'TITULAIRE', 'ACTIF',      5),
(6, 4, 'ASSISTANT', 'ACTIF',      1),
(7, 5, 'ASSISTANT', 'EN_ATTENTE', 1);

-- Horaires du lundi au samedi des pharmacies validées
INSERT INTO horaire (id, jour, heure_ouverture, heure_fermeture, pharmacie_id) VALUES
(1, 'LUNDI', '08:00', '20:00', 1),
(2, 'MARDI', '08:00', '20:00', 1),
(3, 'MERCREDI', '08:00', '20:00', 1),
(4, 'JEUDI', '08:00', '20:00', 1),
(5, 'VENDREDI', '08:00', '20:00', 1),
(6, 'SAMEDI', '08:00', '14:00', 1),
(7, 'LUNDI', '08:30', '19:30', 2),
(8, 'MARDI', '08:30', '19:30', 2),
(9, 'MERCREDI', '08:30', '19:30', 2),
(10, 'JEUDI', '08:30', '19:30', 2),
(11, 'VENDREDI', '08:30', '19:30', 2),
(12, 'SAMEDI', '08:30', '13:30', 2),
(13, 'LUNDI', '08:00', '19:00', 3),
(14, 'MARDI', '08:00', '19:00', 3),
(15, 'MERCREDI', '08:00', '19:00', 3),
(16, 'JEUDI', '08:00', '19:00', 3),
(17, 'VENDREDI', '08:00', '19:00', 3),
(18, 'SAMEDI', '08:00', '13:00', 3);

-- Gardes calculées à partir du moment du chargement
INSERT INTO garde (id, debut, fin, pharmacie_id) VALUES
(1, NOW() - INTERVAL '2 hours', NOW() + INTERVAL '22 hours',         2),  -- en cours
(2, NOW() + INTERVAL '2 days',  NOW() + INTERVAL '2 days 12 hours',  1),  -- à venir
(3, NOW() - INTERVAL '8 days',  NOW() - INTERVAL '7 days 12 hours',  3);  -- passée

-- Les ids sont fixés ci-dessus : les prochains ids automatiques doivent commencer après
SELECT setval(pg_get_serial_sequence('pharmacie', 'id'), (SELECT MAX(id) FROM pharmacie));
SELECT setval(pg_get_serial_sequence('membre_pharmacie', 'id'), (SELECT MAX(id) FROM membre_pharmacie));
SELECT setval(pg_get_serial_sequence('horaire', 'id'), (SELECT MAX(id) FROM horaire));
SELECT setval(pg_get_serial_sequence('garde', 'id'), (SELECT MAX(id) FROM garde));
