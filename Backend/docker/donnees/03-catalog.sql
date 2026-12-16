-- Données de test de catalog-service (catalogue_db).
-- Chargé par le service donnees-test du docker-compose, seulement si la base est vide.
-- ATTENTION : le TRUNCATE efface toutes les données. Les compositions référencent les ids ci-dessous.
TRUNCATE composition_medicament, medicament, principe_actif RESTART IDENTITY CASCADE;
-- Principes actifs (DCI)
INSERT INTO principe_actif (id, nom_dci) VALUES
(1, 'Paracétamol'),
(2, 'Ibuprofène'),
(3, 'Amoxicilline'),
(4, 'Cétirizine'),
(5, 'Oméprazole'),
(6, 'Metformine');
-- Médicaments : statut ACTIF ou RETIRE (date_retrait renseignée seulement pour les retirés)
INSERT INTO medicament (id, nom_commercial, code_barres, forme, ordonnance_requise, condition_conservation, stupefiant, statut, date_retrait, categorie, laboratoire, image_url) VALUES
(1, 'Doliprane 1000',   '3400930000011', 'COMPRIME',     false, 'AMBIANTE',   false, 'ACTIF',  NULL,      'Antalgique', 'Sanofi',        NULL),
(2, 'Efferalgan 500',   '3400930000028', 'COMPRIME',     false, 'AMBIANTE',   false, 'ACTIF',  NULL,      'Antalgique', 'UPSA',           NULL),
(3, 'Advil 400',        '3400930000035', 'COMPRIME',     false, 'AMBIANTE',   false, 'ACTIF',  NULL,      'Anti-inflammatoire', 'Pfizer', NULL),
(4, 'Nurofen Sirop',    '3400930000042', 'SIROP',        false, 'AMBIANTE',   false, 'ACTIF',  NULL,      'Anti-inflammatoire', 'Reckitt', NULL),
(5, 'Clamoxyl 1g',      '3400930000059', 'GELULE',       true,  'AMBIANTE',   false, 'ACTIF',  NULL,      'Antibiotique', 'GSK',          NULL),
(6, 'Zyrtec 10',        '3400930000066', 'COMPRIME',     false, 'AMBIANTE',   false, 'ACTIF',  NULL,      'Antihistaminique', 'UCB',        NULL),
(7, 'Mopral 20',        '3400930000073', 'GELULE',       true,  'AMBIANTE',   false, 'ACTIF',  NULL,      'IPP', 'Takeda',             NULL),
(8, 'Glucophage 850',   '3400930000080', 'COMPRIME',     true,  'AMBIANTE',   false, 'ACTIF',  NULL,      'Antidiabétique', 'Merck',      NULL),
(9, 'Aspégic 1000',     '3400930000097', 'POUDRE',       false, 'AMBIANTE',   false, 'RETIRE', CURRENT_DATE - INTERVAL '30 days', 'Antalgique', 'Sanofi', NULL),
(10, 'Insuline Rapide', '3400930000103', 'INJECTION',    true,  'REFRIGEREE', false, 'ACTIF',  NULL,      'Antidiabétique', 'Lilly',      NULL);
-- Le médicament 23 garde son image de test servie par /images/ (dossier uploads/medicaments monté dans le conteneur)
INSERT INTO medicament (id, nom_commercial, code_barres, forme, ordonnance_requise, condition_conservation, stupefiant, statut, date_retrait, categorie, laboratoire, image_url) VALUES
(23, 'Ventoline', '3400930000233', 'SPRAY', false, 'AMBIANTE', false, 'ACTIF', NULL, 'Bronchodilatateur', 'GSK', 'medicament-23.jpg');
-- Compositions : dosage + unité pour chaque médicament / principe actif
INSERT INTO composition_medicament (id, dosage, unite, medicament_id, principe_actif_id) VALUES
(1,  1000, 'mg',     1, 1),
(2,   500, 'mg',     2, 1),
(3,   400, 'mg',     3, 2),
(4,   100, 'mg/5mL',  4, 2),
(5,  1000, 'mg',     5, 3),
(6,    10, 'mg',     6, 4),
(7,    20, 'mg',     7, 5),
(8,   850, 'mg',     8, 6),
(9,  1000, 'mg',     9, 1),
(10,  100, 'UI/mL', 10, 6),
(11,   100, 'mcg',   23, 1);
-- Les ids sont fixés ci-dessus : les prochains ids automatiques doivent commencer après
SELECT setval(pg_get_serial_sequence('medicament', 'id'), (SELECT MAX(id) FROM medicament));
SELECT setval(pg_get_serial_sequence('principe_actif', 'id'), (SELECT MAX(id) FROM principe_actif));
SELECT setval(pg_get_serial_sequence('composition_medicament', 'id'), (SELECT MAX(id) FROM composition_medicament));
