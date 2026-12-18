ALTER TABLE profil_utilisateur ADD COLUMN keycloak_id VARCHAR(100);
ALTER TABLE profil_utilisateur ALTER COLUMN mot_de_passe DROP NOT NULL;
