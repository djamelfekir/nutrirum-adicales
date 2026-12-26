-- Migration 008 : Matières premières globales ajoutées par le Super Admin (Admin / Dev)
-- Visibles par tous les utilisateurs sur tous les appareils (idempotente, sans perte de données).

CREATE TABLE IF NOT EXISTS global_custom_ingredients (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code                VARCHAR(50) NOT NULL UNIQUE,
    name                VARCHAR(150) NOT NULL,
    category            VARCHAR(30) NOT NULL DEFAULT 'concentrate',
    dm_pct              NUMERIC(6, 2) NOT NULL DEFAULT 88,
    ufl                 NUMERIC(7, 3) NOT NULL DEFAULT 0,
    ufv                 NUMERIC(7, 3) NOT NULL DEFAULT 0,
    pdin_g              NUMERIC(8, 2) NOT NULL DEFAULT 0,
    pdie_g              NUMERIC(8, 2) NOT NULL DEFAULT 0,
    uel                 NUMERIC(6, 3) NOT NULL DEFAULT 0,
    ueb                 NUMERIC(6, 3) NOT NULL DEFAULT 0,
    uem                 NUMERIC(6, 3) NOT NULL DEFAULT 0,
    crude_fiber_pct     NUMERIC(6, 2) NOT NULL DEFAULT 0,
    ndf_pct             NUMERIC(6, 2) NOT NULL DEFAULT 0,
    adf_pct             NUMERIC(6, 2) NOT NULL DEFAULT 0,
    starch_pct          NUMERIC(6, 2) NOT NULL DEFAULT 0,
    fedna_enl_mcal      NUMERIC(7, 3) NOT NULL DEFAULT 0,
    fedna_em_mcal       NUMERIC(7, 3) NOT NULL DEFAULT 0,
    fedna_pb_g          NUMERIC(8, 2) NOT NULL DEFAULT 0,
    fedna_pdia_g        NUMERIC(8, 2) NOT NULL DEFAULT 0,
    ca_g                NUMERIC(8, 2) NOT NULL DEFAULT 0,
    p_g                 NUMERIC(8, 2) NOT NULL DEFAULT 0,
    ee_pct              NUMERIC(6, 2) NOT NULL DEFAULT 0,
    sugars_pct          NUMERIC(6, 2) NOT NULL DEFAULT 0,
    na_g                NUMERIC(8, 2) NOT NULL DEFAULT 0,
    k_g                 NUMERIC(8, 2) NOT NULL DEFAULT 0,
    cl_g                NUMERIC(8, 2) NOT NULL DEFAULT 0,
    s_g                 NUMERIC(8, 2) NOT NULL DEFAULT 0,
    price_dzd_kg        NUMERIC(12, 4) NOT NULL DEFAULT 0,
    verification_status VARCHAR(20) NOT NULL DEFAULT 'pending',
    verified_at         VARCHAR(40),
    source_note         TEXT,
    created_by          UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_global_custom_ingredients_cat
    ON global_custom_ingredients (category, name);
