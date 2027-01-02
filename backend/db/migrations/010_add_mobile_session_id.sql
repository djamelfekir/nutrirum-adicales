-- Migration 010 : Autoriser 1 session PC + 1 session mobile simultanées (tout en bloquant 2 navigateurs sur le même type d'appareil)
-- Idempotente et sans perte de données (exécutée automatiquement par update.sh).

ALTER TABLE users
    ADD COLUMN IF NOT EXISTS active_mobile_session_id VARCHAR(64);
