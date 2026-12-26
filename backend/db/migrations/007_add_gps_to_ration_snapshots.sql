-- Migration 007 : Position GPS enregistrée avec chaque formule sauvegardée
-- Idempotente et sans perte de données (exécutée automatiquement par update.sh).

ALTER TABLE saved_ration_snapshots
    ADD COLUMN IF NOT EXISTS latitude    NUMERIC(9, 6),
    ADD COLUMN IF NOT EXISTS longitude   NUMERIC(9, 6),
    ADD COLUMN IF NOT EXISTS location_at TIMESTAMPTZ;
