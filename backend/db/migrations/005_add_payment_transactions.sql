-- Migration 005 : Historique et idempotence des paiements en ligne (PayPal EUR)
-- Exécution sans perte de données sur le VPS :
--   docker compose -f docker-compose.prod.yml --env-file .env.prod exec -T db psql -U nutrirum nutrirum < backend/db/migrations/005_add_payment_transactions.sql

CREATE TABLE IF NOT EXISTS payment_transactions (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id       UUID REFERENCES tenants(id) ON DELETE SET NULL,
    user_email      VARCHAR(255),
    provider        VARCHAR(30) NOT NULL,   -- 'chargily_pay_v2' | 'paypal'
    external_id     VARCHAR(150) UNIQUE,    -- checkout_id Chargily ou order_id PayPal
    plan_id         VARCHAR(20) NOT NULL,   -- '3m' | '6m' | '12m'
    duration_days   INT NOT NULL,
    amount          NUMERIC(12,2) NOT NULL,
    currency        VARCHAR(3) NOT NULL,    -- 'DZD' | 'EUR'
    country_code    VARCHAR(2),
    status          VARCHAR(30) NOT NULL DEFAULT 'pending', -- 'pending' | 'paid' | 'failed' | 'cancelled'
    raw_payload     JSONB,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    paid_at         TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_payment_tx_tenant ON payment_transactions (tenant_id);
CREATE INDEX IF NOT EXISTS idx_payment_tx_status ON payment_transactions (status);
