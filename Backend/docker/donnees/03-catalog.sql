-- Données de test de catalog-service (catalogue_db).
-- Chargé par le service donnees-test du docker-compose, seulement si la base est vide.
-- ATTENTION : le TRUNCATE efface toutes les données. Les compositions référencent les ids ci-dessous.
SET client_encoding = 'UTF8';
TRUNCATE composition_medicament, medicament, principe_actif RESTART IDENTITY CASCADE;

-- Principes actifs (DCI)
INSERT INTO principe_actif (id, nom_dci) VALUES
(1, 'Paracétamol'),
(2, 'Ibuprofène'),
(3, 'Amoxicilline'),
(4, 'Cétirizine'),
(5, 'Oméprazole'),
(6, 'Metformine'),
(7, 'Aspirine'),
(8, 'Azithromycine'),
(9, 'Loratadine'),
(10, 'Pantoprazole');

-- Médicaments
INSERT INTO medicament (id, nom_commercial, code_barres, forme, ordonnance_requise, condition_conservation, stupefiant, statut, date_retrait, categorie, laboratoire, image_url) VALUES
-- Paracétamol COMPRIME (3 équivalents)
(1,  'Doliprane 1000',   '3400930000011', 'COMPRIME',  false, 'AMBIANTE',   false, 'ACTIF',  NULL, 'Antalgique',           'Sanofi',    NULL),
(2,  'Efferalgan 500',   '3400930000028', 'COMPRIME',  false, 'AMBIANTE',   false, 'ACTIF',  NULL, 'Antalgique',           'UPSA',      NULL),
(11, 'Panadol 1000',     '3400930000111', 'COMPRIME',  false, 'AMBIANTE',   false, 'ACTIF',  NULL, 'Antalgique',           'GSK',       NULL),
(12, 'Dafalgan 500',     '3400930000112', 'COMPRIME',  false, 'AMBIANTE',   false, 'ACTIF',  NULL, 'Antalgique',           'UPSA',      NULL),
-- Ibuprofène COMPRIME (2 équivalents)
(3,  'Advil 400',        '3400930000035', 'COMPRIME',  false, 'AMBIANTE',   false, 'ACTIF',  NULL, 'Anti-inflammatoire',   'Pfizer',    NULL),
(13, 'Nurofen 400',      '3400930000113', 'COMPRIME',  false, 'AMBIANTE',   false, 'ACTIF',  NULL, 'Anti-inflammatoire',   'Reckitt',   NULL),
(14, 'Brufen 400',       '3400930000114', 'COMPRIME',  false, 'AMBIANTE',   false, 'ACTIF',  NULL, 'Anti-inflammatoire',   'Abbott',    NULL),
-- Ibuprofène SIROP (1 équivalent)
(4,  'Nurofen Sirop',    '3400930000042', 'SIROP',     false, 'AMBIANTE',   false, 'ACTIF',  NULL, 'Anti-inflammatoire',   'Reckitt',   NULL),
(15, 'Advil Sirop',      '3400930000115', 'SIROP',     false, 'AMBIANTE',   false, 'ACTIF',  NULL, 'Anti-inflammatoire',   'Pfizer',    NULL),
-- Amoxicilline GELULE (2 équivalents)
(5,  'Clamoxyl 1g',      '3400930000059', 'GELULE',    true,  'AMBIANTE',   false, 'ACTIF',  NULL, 'Antibiotique',         'GSK',       NULL),
(16, 'Amoxil 1g',        '3400930000116', 'GELULE',    true,  'AMBIANTE',   false, 'ACTIF',  NULL, 'Antibiotique',         'Pfizer',    NULL),
(17, 'Flemoxin 1g',      '3400930000117', 'GELULE',    true,  'AMBIANTE',   false, 'ACTIF',  NULL, 'Antibiotique',         'Astellas',  NULL),
-- Cétirizine COMPRIME (1 équivalent)
(6,  'Zyrtec 10',        '3400930000066', 'COMPRIME',  false, 'AMBIANTE',   false, 'ACTIF',  NULL, 'Antihistaminique',     'UCB',       NULL),
(18, 'Reactine 10',      '3400930000118', 'COMPRIME',  false, 'AMBIANTE',   false, 'ACTIF',  NULL, 'Antihistaminique',     'Pfizer',    NULL),
-- Oméprazole GELULE (2 équivalents)
(7,  'Mopral 20',        '3400930000073', 'GELULE',    true,  'AMBIANTE',   false, 'ACTIF',  NULL, 'IPP',                  'Takeda',    NULL),
(19, 'Zoltum 20',        '3400930000119', 'GELULE',    true,  'AMBIANTE',   false, 'ACTIF',  NULL, 'IPP',                  'AstraZeneca',NULL),
(20, 'Losec 20',         '3400930000120', 'GELULE',    true,  'AMBIANTE',   false, 'ACTIF',  NULL, 'IPP',                  'AstraZeneca',NULL),
-- Metformine COMPRIME (1 équivalent)
(8,  'Glucophage 850',   '3400930000080', 'COMPRIME',  true,  'AMBIANTE',   false, 'ACTIF',  NULL, 'Antidiabétique',       'Merck',     NULL),
(21, 'Stagid 700',       '3400930000121', 'COMPRIME',  true,  'AMBIANTE',   false, 'ACTIF',  NULL, 'Antidiabétique',       'Merck',     NULL),
-- Retiré
(9,  'Aspégic 1000',     '3400930000097', 'POUDRE',    false, 'AMBIANTE',   false, 'RETIRE', CURRENT_DATE - INTERVAL '30 days', 'Antalgique', 'Sanofi', NULL),
-- Injection seule
(10, 'Insuline Rapide',  '3400930000103', 'INJECTION', true,  'REFRIGEREE', false, 'ACTIF',  NULL, 'Antidiabétique',       'Lilly',     NULL),
-- Avec image
(23, 'Ventoline',        '3400930000233', 'SPRAY',     false, 'AMBIANTE',   false, 'ACTIF',  NULL, 'Bronchodilatateur',    'GSK',       'medicament-23.jpg');

-- Compositions
INSERT INTO composition_medicament (id, dosage, unite, medicament_id, principe_actif_id) VALUES
-- Paracétamol
(1,  1000, 'mg',      1,  1),
(2,   500, 'mg',      2,  1),
(12, 1000, 'mg',      11, 1),
(13,  500, 'mg',      12, 1),
-- Ibuprofène
(3,   400, 'mg',      3,  2),
(14,  400, 'mg',      13, 2),
(15,  400, 'mg',      14, 2),
(4,   100, 'mg/5mL',  4,  2),
(16,  100, 'mg/5mL',  15, 2),
-- Amoxicilline
(5,  1000, 'mg',      5,  3),
(17, 1000, 'mg',      16, 3),
(18, 1000, 'mg',      17, 3),
-- Cétirizine
(6,    10, 'mg',      6,  4),
(19,   10, 'mg',      18, 4),
-- Oméprazole
(7,    20, 'mg',      7,  5),
(20,   20, 'mg',      19, 5),
(21,   20, 'mg',      20, 5),
-- Metformine
(8,   850, 'mg',      8,  6),
(22,  700, 'mg',      21, 6),
-- Retiré / autres
(9,  1000, 'mg',      9,  1),
(10,  100, 'UI/mL',   10, 6),
(11,  100, 'mcg',     23, 1);

-- Réinitialiser les séquences
SELECT setval(pg_get_serial_sequence('medicament', 'id'), (SELECT MAX(id) FROM medicament));
SELECT setval(pg_get_serial_sequence('principe_actif', 'id'), (SELECT MAX(id) FROM principe_actif));
SELECT setval(pg_get_serial_sequence('composition_medicament', 'id'), (SELECT MAX(id) FROM composition_medicament));
