CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================
-- 1. TYPES & ENUMS
-- ============================================================
CREATE TYPE user_role AS ENUM ('super_admin', 'admin', 'nutritionist', 'sales_rep', 'farmer');
CREATE TYPE subscription_plan AS ENUM ('free', 'pro', 'enterprise');
CREATE TYPE species_type AS ENUM ('dairy_cattle', 'beef_cattle', 'sheep', 'goat');
CREATE TYPE lactation_stage AS ENUM ('early', 'mid', 'late', 'dry', 'none');
CREATE TYPE ingredient_category AS ENUM (
    'forage', 'concentrate', 'byproduct', 'mineral_cmv', 'urea_additive'
);
CREATE TYPE ration_mode AS ENUM ('manual', 'optimization');
CREATE TYPE ration_status AS ENUM ('draft', 'validated', 'archived');
CREATE TYPE constraint_unit AS ENUM ('kg_as_fed', 'kg_dm', 'pct_dm');

-- ============================================================
-- 2. ORGANISATIONS & UTILISATEURS
-- ============================================================
CREATE TYPE nutrition_standard AS ENUM ('INRA', 'FEDNA');
CREATE TYPE verification_status AS ENUM ('pending', 'verified');

CREATE TABLE tenants (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name                VARCHAR(150) NOT NULL DEFAULT 'Sarl Adicales Algerie',
    currency            CHAR(3) NOT NULL DEFAULT 'DZD',
    default_standard    nutrition_standard NOT NULL DEFAULT 'INRA',
    plan                subscription_plan NOT NULL DEFAULT 'free',
    plan_expires_at     TIMESTAMPTZ,
    locale              VARCHAR(10) NOT NULL DEFAULT 'fr-DZ',
    logo_url            TEXT,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Codes d'activation prépayés gérés par le Super-Admin (développeur)
CREATE TABLE license_keys (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code                    VARCHAR(32) NOT NULL UNIQUE, -- ex: ADIC-PRO-8F4K-9M2P
    plan                    subscription_plan NOT NULL DEFAULT 'pro',
    duration_days           INTEGER NOT NULL CHECK (duration_days > 0), -- 30, 180, 365
    is_active               BOOLEAN NOT NULL DEFAULT TRUE,
    created_by              UUID REFERENCES users(id) ON DELETE SET NULL,
    redeemed_by_tenant_id   UUID REFERENCES tenants(id) ON DELETE SET NULL,
    redeemed_at             TIMESTAMPTZ,
    note                    TEXT,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE users (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id       UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    email           VARCHAR(255) NOT NULL UNIQUE,
    password_hash   TEXT NOT NULL,
    full_name       VARCHAR(150) NOT NULL,
    role            user_role NOT NULL DEFAULT 'nutritionist',
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    active_session_id VARCHAR(64),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE farms (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id       UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    name            VARCHAR(150) NOT NULL,
    region          VARCHAR(100),
    contact_name    VARCHAR(150),
    contact_phone   VARCHAR(40),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_farms_tenant ON farms(tenant_id);

-- ============================================================
-- 3. INGRÉDIENTS (Valeurs nutritionnelles par kg de MS - INRA)
-- ============================================================
CREATE TABLE ingredients (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id               UUID REFERENCES tenants(id) ON DELETE CASCADE,
    is_global               BOOLEAN NOT NULL DEFAULT FALSE,
    source_ingredient_id    UUID REFERENCES ingredients(id) ON DELETE SET NULL,
    code                    VARCHAR(50) NOT NULL,
    name                    VARCHAR(150) NOT NULL,
    category                ingredient_category NOT NULL,
    inra_ref_code           VARCHAR(30),

    dm_pct                  NUMERIC(5,2) NOT NULL CHECK (dm_pct > 0 AND dm_pct <= 100),
    ufl                     NUMERIC(6,3) NOT NULL DEFAULT 0 CHECK (ufl >= 0),
    ufv                     NUMERIC(6,3) NOT NULL DEFAULT 0 CHECK (ufv >= 0),
    pdin_g                  NUMERIC(7,2) NOT NULL DEFAULT 0 CHECK (pdin_g >= 0),
    pdie_g                  NUMERIC(7,2) NOT NULL DEFAULT 0 CHECK (pdie_g >= 0),
    uel                     NUMERIC(5,3) NOT NULL DEFAULT 0 CHECK (uel >= 0),
    ueb                     NUMERIC(5,3) NOT NULL DEFAULT 0 CHECK (ueb >= 0),
    uem                     NUMERIC(5,3) NOT NULL DEFAULT 0 CHECK (uem >= 0),
    crude_fiber_pct         NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK (crude_fiber_pct >= 0),
    ndf_pct                 NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK (ndf_pct >= 0),
    adf_pct                 NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK (adf_pct >= 0), -- FAD (FEDNA)
    starch_pct              NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK (starch_pct >= 0),
    ca_g                    NUMERIC(7,2) NOT NULL DEFAULT 0 CHECK (ca_g >= 0),
    p_g                     NUMERIC(7,2) NOT NULL DEFAULT 0 CHECK (p_g >= 0),

    -- Valeurs référentiel FEDNA Espagne (par kg MS — vérifiables par l'admin)
    fedna_ref_code          VARCHAR(30),
    fedna_enl_mcal          NUMERIC(6,3) NOT NULL DEFAULT 0 CHECK (fedna_enl_mcal >= 0), -- ENl (Mcal/kg MS)
    fedna_em_mcal           NUMERIC(6,3) NOT NULL DEFAULT 0 CHECK (fedna_em_mcal >= 0),  -- EM (Mcal/kg MS)
    fedna_pb_g              NUMERIC(7,2) NOT NULL DEFAULT 0 CHECK (fedna_pb_g >= 0),     -- Proteína Bruta (g/kg MS)
    fedna_pdia_g            NUMERIC(7,2) NOT NULL DEFAULT 0 CHECK (fedna_pdia_g >= 0),   -- Protéine by-pass (g/kg MS)

    -- Workflow de validation administrateur avant publication
    verification_status     verification_status NOT NULL DEFAULT 'pending',
    verified_by             UUID REFERENCES users(id) ON DELETE SET NULL,
    verified_at             TIMESTAMPTZ,
    source_note             TEXT,

    default_max_pct_dm      NUMERIC(5,2) CHECK (default_max_pct_dm BETWEEN 0 AND 100),
    default_max_as_fed_kg   NUMERIC(6,3) CHECK (default_max_as_fed_kg >= 0),
    reference_price_dzd_kg  NUMERIC(12,4) NOT NULL DEFAULT 0 CHECK (reference_price_dzd_kg >= 0),

    created_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT now(),

    CONSTRAINT chk_global_tenant_consistency CHECK (
        (is_global = TRUE AND tenant_id IS NULL) OR
        (is_global = FALSE AND tenant_id IS NOT NULL)
    )
);
CREATE UNIQUE INDEX uq_ingredient_global_code ON ingredients(code) WHERE is_global = TRUE;
CREATE UNIQUE INDEX uq_ingredient_tenant_code ON ingredients(tenant_id, code) WHERE tenant_id IS NOT NULL;

CREATE TABLE tenant_ingredient_prices (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id               UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    ingredient_id           UUID NOT NULL REFERENCES ingredients(id) ON DELETE CASCADE,
    price_per_kg_as_fed     NUMERIC(12,4) NOT NULL CHECK (price_per_kg_as_fed >= 0),
    effective_from          DATE NOT NULL DEFAULT CURRENT_DATE,
    updated_by              UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_prices_lookup
    ON tenant_ingredient_prices(tenant_id, ingredient_id, effective_from DESC, created_at DESC);

-- ============================================================
-- 4. LOTS / PROFILS ANIMAUX
-- ============================================================
CREATE TABLE animal_groups (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id               UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    farm_id                 UUID REFERENCES farms(id) ON DELETE SET NULL,
    name                    VARCHAR(150) NOT NULL,
    species                 species_type NOT NULL,
    head_count              INTEGER NOT NULL DEFAULT 1 CHECK (head_count > 0),
    live_weight_kg          NUMERIC(6,1) NOT NULL CHECK (live_weight_kg > 0),
    parity_multiparous      BOOLEAN NOT NULL DEFAULT TRUE,
    milk_yield_l            NUMERIC(6,2) NOT NULL DEFAULT 0 CHECK (milk_yield_l >= 0),
    fat_g_l                 NUMERIC(5,2) NOT NULL DEFAULT 38 CHECK (fat_g_l >= 0),
    protein_g_l             NUMERIC(5,2) NOT NULL DEFAULT 32 CHECK (protein_g_l >= 0),
    lactation_stage         lactation_stage NOT NULL DEFAULT 'mid',
    target_adg_g            NUMERIC(6,1) NOT NULL DEFAULT 0 CHECK (target_adg_g >= 0),
    activity_factor         NUMERIC(4,2) NOT NULL DEFAULT 1.10,
    computed_requirements   JSONB,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_animal_groups_tenant_farm ON animal_groups(tenant_id, farm_id);

-- ============================================================
-- 5. RATIONS, LIGNES, CONTRAINTES & RAPPORTS PDF
-- ============================================================
CREATE TABLE rations (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id               UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    animal_group_id         UUID NOT NULL REFERENCES animal_groups(id) ON DELETE CASCADE,
    created_by              UUID REFERENCES users(id) ON DELETE SET NULL,
    name                    VARCHAR(150) NOT NULL,
    version                 INTEGER NOT NULL DEFAULT 1,
    mode                    ration_mode NOT NULL,
    standard_used           nutrition_standard NOT NULL DEFAULT 'INRA',
    status                  ration_status NOT NULL DEFAULT 'draft',
    solver_status           VARCHAR(40),
    total_as_fed_kg         NUMERIC(8,3),
    total_dm_kg             NUMERIC(8,3),
    cost_per_head_day       NUMERIC(12,2),
    cost_per_liter_milk     NUMERIC(12,2),
    currency_snapshot       CHAR(3) NOT NULL DEFAULT 'DZD',
    requirements_snapshot   JSONB NOT NULL,
    nutritional_summary     JSONB,
    alerts                  JSONB NOT NULL DEFAULT '[]'::jsonb,
    notes                   TEXT,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_rations_tenant_group ON rations(tenant_id, animal_group_id, created_at DESC);

CREATE TABLE ration_items (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id               UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    ration_id               UUID NOT NULL REFERENCES rations(id) ON DELETE CASCADE,
    ingredient_id           UUID NOT NULL REFERENCES ingredients(id) ON DELETE RESTRICT,
    is_locked               BOOLEAN NOT NULL DEFAULT FALSE,
    min_value               NUMERIC(8,3),
    max_value               NUMERIC(8,3),
    constraint_unit         constraint_unit NOT NULL DEFAULT 'kg_as_fed',
    qty_as_fed_kg           NUMERIC(8,3) NOT NULL DEFAULT 0 CHECK (qty_as_fed_kg >= 0),
    qty_dm_kg               NUMERIC(8,3) NOT NULL DEFAULT 0 CHECK (qty_dm_kg >= 0),
    pct_dm                  NUMERIC(5,2) NOT NULL DEFAULT 0,
    unit_price_snapshot     NUMERIC(12,4) NOT NULL DEFAULT 0,
    UNIQUE (ration_id, ingredient_id)
);

CREATE TABLE ration_optimization_rules (
    ration_id               UUID PRIMARY KEY REFERENCES rations(id) ON DELETE CASCADE,
    tenant_id               UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    substitution_rate       NUMERIC(4,2) NOT NULL DEFAULT 0.45,
    min_forage_pct_dm       NUMERIC(5,2) NOT NULL DEFAULT 45.0,
    min_cb_pct_dm           NUMERIC(5,2) NOT NULL DEFAULT 15.0,
    min_ndf_pct_dm          NUMERIC(5,2) NOT NULL DEFAULT 30.0,
    max_starch_pct_dm       NUMERIC(5,2) NOT NULL DEFAULT 25.0,
    max_pdi_gap_g_per_ufl   NUMERIC(5,2) NOT NULL DEFAULT 15.0,
    ca_p_min                NUMERIC(4,2) NOT NULL DEFAULT 1.30,
    ca_p_max                NUMERIC(4,2) NOT NULL DEFAULT 2.20
);

CREATE TABLE ration_reports (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id               UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    ration_id               UUID NOT NULL REFERENCES rations(id) ON DELETE CASCADE,
    generated_by            UUID REFERENCES users(id) ON DELETE SET NULL,
    storage_key             TEXT NOT NULL,
    head_count_snapshot     INTEGER NOT NULL,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================
-- 6. ROW-LEVEL SECURITY (Isolation stricte multi-tenant)
-- ============================================================
ALTER TABLE farms ENABLE ROW LEVEL SECURITY;
CREATE POLICY farms_isolation ON farms
    USING (tenant_id = NULLIF(current_setting('app.current_tenant_id', TRUE), '')::uuid)
    WITH CHECK (tenant_id = NULLIF(current_setting('app.current_tenant_id', TRUE), '')::uuid);

ALTER TABLE ingredients ENABLE ROW LEVEL SECURITY;
CREATE POLICY ingredients_isolation ON ingredients
    USING (
        is_global = TRUE
        OR tenant_id = NULLIF(current_setting('app.current_tenant_id', TRUE), '')::uuid
    )
    WITH CHECK (
        is_global = FALSE
        AND tenant_id = NULLIF(current_setting('app.current_tenant_id', TRUE), '')::uuid
    );

ALTER TABLE tenant_ingredient_prices ENABLE ROW LEVEL SECURITY;
CREATE POLICY prices_isolation ON tenant_ingredient_prices
    USING (tenant_id = NULLIF(current_setting('app.current_tenant_id', TRUE), '')::uuid)
    WITH CHECK (tenant_id = NULLIF(current_setting('app.current_tenant_id', TRUE), '')::uuid);

ALTER TABLE animal_groups ENABLE ROW LEVEL SECURITY;
CREATE POLICY animal_groups_isolation ON animal_groups
    USING (tenant_id = NULLIF(current_setting('app.current_tenant_id', TRUE), '')::uuid)
    WITH CHECK (tenant_id = NULLIF(current_setting('app.current_tenant_id', TRUE), '')::uuid);

ALTER TABLE rations ENABLE ROW LEVEL SECURITY;
CREATE POLICY rations_isolation ON rations
    USING (tenant_id = NULLIF(current_setting('app.current_tenant_id', TRUE), '')::uuid)
    WITH CHECK (tenant_id = NULLIF(current_setting('app.current_tenant_id', TRUE), '')::uuid);

ALTER TABLE ration_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY ration_items_isolation ON ration_items
    USING (tenant_id = NULLIF(current_setting('app.current_tenant_id', TRUE), '')::uuid)
    WITH CHECK (tenant_id = NULLIF(current_setting('app.current_tenant_id', TRUE), '')::uuid);

ALTER TABLE ration_optimization_rules ENABLE ROW LEVEL SECURITY;
CREATE POLICY ration_rules_isolation ON ration_optimization_rules
    USING (tenant_id = NULLIF(current_setting('app.current_tenant_id', TRUE), '')::uuid)
    WITH CHECK (tenant_id = NULLIF(current_setting('app.current_tenant_id', TRUE), '')::uuid);

ALTER TABLE ration_reports ENABLE ROW LEVEL SECURITY;
CREATE POLICY ration_reports_isolation ON ration_reports
    USING (tenant_id = NULLIF(current_setting('app.current_tenant_id', TRUE), '')::uuid)
    WITH CHECK (tenant_id = NULLIF(current_setting('app.current_tenant_id', TRUE), '')::uuid);

CREATE TABLE IF NOT EXISTS payment_transactions (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id       UUID REFERENCES tenants(id) ON DELETE SET NULL,
    user_email      VARCHAR(255),
    provider        VARCHAR(30) NOT NULL,
    external_id     VARCHAR(150) UNIQUE,
    plan_id         VARCHAR(20) NOT NULL,
    duration_days   INT NOT NULL,
    amount          NUMERIC(12,2) NOT NULL,
    currency        VARCHAR(3) NOT NULL,
    country_code    VARCHAR(2),
    status          VARCHAR(30) NOT NULL DEFAULT 'pending',
    raw_payload     JSONB,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    paid_at         TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_payment_tx_tenant ON payment_transactions (tenant_id);
CREATE INDEX IF NOT EXISTS idx_payment_tx_status ON payment_transactions (status);

-- Sauvegarde cloud des rations / optimisations (synchronisation + consultation Super Admin)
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
    latitude           NUMERIC(9, 6),
    longitude          NUMERIC(9, 6),
    location_at        TIMESTAMPTZ,
    created_at         TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_saved_ration_snapshots_tenant
    ON saved_ration_snapshots (tenant_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_saved_ration_snapshots_created
    ON saved_ration_snapshots (created_at DESC);

-- Matières premières globales ajoutées par le Super Admin (Admin / Dev)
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
