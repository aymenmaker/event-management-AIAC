-- Fonction métier nullable pour préserver tous les comptes historiques.
-- Les autorisations continuent d'utiliser exclusivement users.role.
ALTER TABLE users
    ADD COLUMN requester_type VARCHAR(50) NULL AFTER role;
