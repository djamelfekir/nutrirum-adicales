-- Migration 003 : Dates de début/fin d'abonnement + Statistiques d'usage (dernière connexion, temps passé, connexions 30j)
-- Exécution sans perte de données sur le VPS :
--   docker compose -f docker-compose.prod.yml --env-file .env.prod exec -T db psql -U nutrirum nutrirum < backend/db/migrations/003_add_subscription_dates_and_usage_stats.sql

ALTER TABLE tenants
    ADD COLUMN IF NOT EXISTS plan_started_at TIMESTAMPTZ;

ALTER TABLE users
    ADD COLUMN IF NOT EXISTS last_login_at        TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS total_active_seconds BIGINT NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS user_login_events (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id    UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    user_id      UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    logged_in_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_login_events_tenant_date
    ON user_login_events(tenant_id, logged_in_at DESC);
