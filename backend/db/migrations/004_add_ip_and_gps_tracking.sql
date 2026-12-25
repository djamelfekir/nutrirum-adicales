-- Migration 004 : Suivi de la dernière adresse IP et des coordonnées GPS (si autorisées par l'utilisateur)
-- Exécution sans perte de données sur le VPS :
--   docker compose -f docker-compose.prod.yml --env-file .env.prod exec -T db psql -U nutrirum nutrirum < backend/db/migrations/004_add_ip_and_gps_tracking.sql

ALTER TABLE users
    ADD COLUMN IF NOT EXISTS last_login_ip    VARCHAR(64),
    ADD COLUMN IF NOT EXISTS last_latitude    NUMERIC(9,6),
    ADD COLUMN IF NOT EXISTS last_longitude   NUMERIC(9,6),
    ADD COLUMN IF NOT EXISTS last_location_at TIMESTAMPTZ;

ALTER TABLE user_login_events
    ADD COLUMN IF NOT EXISTS ip_address VARCHAR(64),
    ADD COLUMN IF NOT EXISTS latitude   NUMERIC(9,6),
    ADD COLUMN IF NOT EXISTS longitude  NUMERIC(9,6);
