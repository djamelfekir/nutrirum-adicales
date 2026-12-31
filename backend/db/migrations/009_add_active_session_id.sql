-- Migration 009 : Session unique active par compte client (anti-partage de compte)
-- Idempotente et sans perte de données (exécutée automatiquement par update.sh).

ALTER TABLE users
    ADD COLUMN IF NOT EXISTS active_session_id VARCHAR(64);
