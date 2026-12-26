-- Adresse postale, facultative : saisie dans « Mon profil », montrée à la pharmacie qui reçoit une réservation.
ALTER TABLE profil_utilisateur ADD COLUMN adresse VARCHAR(200);
