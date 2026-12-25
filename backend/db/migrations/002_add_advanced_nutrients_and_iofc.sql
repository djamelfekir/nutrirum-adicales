-- Migration 002 : Minéraux avancés (BACA/DCAD), EE, Sucres & Marge laitière (IOFC)
-- Exécutable sans perte de données sur une base PostgreSQL déjà en ligne :
--   docker compose -f docker-compose.prod.yml --env-file .env.prod exec -T db psql -U nutrirum nutrirum < backend/db/migrations/002_add_advanced_nutrients_and_iofc.sql

ALTER TABLE ingredients
    ADD COLUMN IF NOT EXISTS ee_pct      NUMERIC(5,2) NOT NULL DEFAULT 0,   -- Matière grasse (% MS)
    ADD COLUMN IF NOT EXISTS sugars_pct  NUMERIC(5,2) NOT NULL DEFAULT 0,   -- Sucres solubles (% MS)
    ADD COLUMN IF NOT EXISTS na_g        NUMERIC(6,2) NOT NULL DEFAULT 0,   -- Sodium (g/kg MS)
    ADD COLUMN IF NOT EXISTS k_g         NUMERIC(6,2) NOT NULL DEFAULT 0,   -- Potassium (g/kg MS)
    ADD COLUMN IF NOT EXISTS cl_g        NUMERIC(6,2) NOT NULL DEFAULT 0,   -- Chlore (g/kg MS)
    ADD COLUMN IF NOT EXISTS s_g         NUMERIC(6,2) NOT NULL DEFAULT 0;   -- Soufre (g/kg MS)

ALTER TABLE animal_groups
    ADD COLUMN IF NOT EXISTS milk_price_dzd_l NUMERIC(10,2) NOT NULL DEFAULT 90.00;

ALTER TABLE rations
    ADD COLUMN IF NOT EXISTS iofc_per_head_day NUMERIC(12,2),
    ADD COLUMN IF NOT EXISTS dcad_meq_kg_dm    NUMERIC(8,1);

CREATE TABLE IF NOT EXISTS audit_logs (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id   UUID REFERENCES tenants(id) ON DELETE CASCADE,
    user_id     UUID REFERENCES users(id) ON DELETE SET NULL,
    action      VARCHAR(80) NOT NULL,
    entity_type VARCHAR(60) NOT NULL,
    entity_id   TEXT,
    details     JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_audit_logs_tenant ON audit_logs(tenant_id, created_at DESC);
