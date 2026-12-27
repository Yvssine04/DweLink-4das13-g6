ALTER TABLE justificatif_demande
    ADD COLUMN IF NOT EXISTS content_type VARCHAR(100),
    ADD COLUMN IF NOT EXISTS chemin_fichier VARCHAR(500);
