-- Migration 006 : Sauvegarde cloud complète des rations / optimisations des abonnés
-- Permet la synchronisation multi-appareils et la consultation Super Admin.

CREATE TABLE IF NOT EXISTS saved_ration_snapshots (
    id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id          UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    user_id            UUID REFERENCES users(id) ON DELETE SET NULL,
    user_email         VARCHAR(255),
    user_name          VARCHAR(255),
    name               VARCHAR(255) NOT NULL,
    farm_name          VARCHAR(255),
    standard           VARCHAR(16) NOT NULL DEFAULT 'INRA',
    mode               VARCHAR(24) NOT NULL DEFAULT 'manual',
    head_count         INTEGER NOT NULL DEFAULT 1,
    cost_per_head_day  NUMERIC(12, 2) NOT NULL DEFAULT 0,
    cost_per_liter_milk NUMERIC(12, 2),
    iofc_per_head_day  NUMERIC(12, 2),
    total_dm_kg        NUMERIC(10, 3) NOT NULL DEFAULT 0,
    total_as_fed_kg    NUMERIC(10, 3) NOT NULL DEFAULT 0,
    profile_json       JSONB NOT NULL DEFAULT '{}'::jsonb,
    quantities_json    JSONB NOT NULL DEFAULT '{}'::jsonb,
    prices_json        JSONB,
    requirements_json  JSONB,
    evaluation_json    JSONB,
    created_at         TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_saved_ration_snapshots_tenant
    ON saved_ration_snapshots (tenant_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_saved_ration_snapshots_created
    ON saved_ration_snapshots (created_at DESC);
