ALTER TABLE demande_pharmacien
    ALTER COLUMN numero_ordre DROP NOT NULL,
    ADD COLUMN IF NOT EXISTS universite VARCHAR(255),
    ADD COLUMN IF NOT EXISTS annee_obtention INTEGER,
    ADD COLUMN IF NOT EXISTS numero_cin VARCHAR(8),
    ADD COLUMN IF NOT EXISTS annees_experience INTEGER;
