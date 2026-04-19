-- ============================================================
-- Migration 001: Initial Schema
-- Run in Supabase SQL Editor
-- ============================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ─── ENUM TYPES ──────────────────────────────────────────────────────────────

CREATE TYPE user_role AS ENUM ('user', 'service_provider', 'admin');
CREATE TYPE tx_type AS ENUM ('deposit', 'transfer', 'payment', 'commission', 'refund', 'subscription');
CREATE TYPE tx_status AS ENUM ('pending', 'completed', 'failed', 'refunded');
CREATE TYPE order_status AS ENUM ('pending', 'in_progress', 'completed', 'cancelled', 'refunded');
CREATE TYPE notif_type AS ENUM ('transaction', 'order', 'subscription', 'system');
CREATE TYPE sub_status AS ENUM ('active', 'expired', 'cancelled');

-- ─── USERS ───────────────────────────────────────────────────────────────────

CREATE TABLE users (
  id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email               TEXT UNIQUE NOT NULL,
  password_hash       TEXT,
  full_name           TEXT,
  avatar_url          TEXT,
  role                user_role NOT NULL DEFAULT 'user',
  oauth_provider      TEXT,
  oauth_provider_id   TEXT,
  is_active           BOOLEAN NOT NULL DEFAULT TRUE,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX idx_users_oauth ON users (oauth_provider, oauth_provider_id) WHERE oauth_provider IS NOT NULL;

-- ─── WALLETS ─────────────────────────────────────────────────────────────────

CREATE TABLE wallets (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  balance         NUMERIC(14, 2) NOT NULL DEFAULT 0.00 CHECK (balance >= 0),
  locked_balance  NUMERIC(14, 2) NOT NULL DEFAULT 0.00 CHECK (locked_balance >= 0),
  currency        TEXT NOT NULL DEFAULT 'USD',
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX idx_wallets_user_id ON wallets (user_id);

-- Platform treasury wallet (special wallet — no user association enforced)
INSERT INTO users (id, email, full_name, role, is_active)
VALUES (
  '00000000-0000-0000-0000-000000000001',
  'treasury@finplatform.internal',
  'Platform Treasury',
  'admin',
  true
) ON CONFLICT (id) DO NOTHING;

INSERT INTO wallets (user_id, balance, currency)
VALUES ('00000000-0000-0000-0000-000000000001', 0, 'USD')
ON CONFLICT DO NOTHING;

-- ─── TRANSACTIONS ─────────────────────────────────────────────────────────────

CREATE TABLE transactions (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  from_wallet_id    UUID REFERENCES wallets(id),
  to_wallet_id      UUID REFERENCES wallets(id),
  amount            NUMERIC(14, 2) NOT NULL CHECK (amount > 0),
  commission        NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
  net_amount        NUMERIC(14, 2),
  type              tx_type NOT NULL,
  status            tx_status NOT NULL DEFAULT 'pending',
  idempotency_key   TEXT UNIQUE,
  metadata          JSONB,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── SERVICES ─────────────────────────────────────────────────────────────────

CREATE TABLE services (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  provider_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title       TEXT NOT NULL,
  description TEXT,
  price       NUMERIC(14, 2) NOT NULL CHECK (price > 0),
  category    TEXT,
  is_active   BOOLEAN NOT NULL DEFAULT TRUE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── ORDERS ───────────────────────────────────────────────────────────────────

CREATE TABLE orders (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  service_id      UUID NOT NULL REFERENCES services(id),
  transaction_id  UUID REFERENCES transactions(id),
  amount          NUMERIC(14, 2) NOT NULL,
  status          order_status NOT NULL DEFAULT 'pending',
  note            TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── NOTIFICATIONS ────────────────────────────────────────────────────────────

CREATE TABLE notifications (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type        notif_type NOT NULL DEFAULT 'system',
  title       TEXT NOT NULL,
  body        TEXT,
  is_read     BOOLEAN NOT NULL DEFAULT FALSE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── SUBSCRIPTION PLANS ───────────────────────────────────────────────────────

CREATE TABLE subscription_plans (
  id             UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name           TEXT NOT NULL UNIQUE,
  description    TEXT,
  price          NUMERIC(14, 2) NOT NULL CHECK (price >= 0),
  duration_days  INTEGER NOT NULL DEFAULT 30,
  privileges     JSONB NOT NULL DEFAULT '{}',
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Seed default plans
INSERT INTO subscription_plans (name, description, price, duration_days, privileges) VALUES
  ('Free', 'Basic access with standard limits', 0.00, 30, '{"max_transfers_per_day": 5, "commission_discount": 0}'),
  ('Pro', 'Higher limits and 1% commission discount', 9.99, 30, '{"max_transfers_per_day": 50, "commission_discount": 0.01}'),
  ('Business', 'Unlimited transfers and 2% commission discount', 29.99, 30, '{"max_transfers_per_day": -1, "commission_discount": 0.02}');

-- ─── USER SUBSCRIPTIONS ───────────────────────────────────────────────────────

CREATE TABLE user_subscriptions (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  plan_id     UUID NOT NULL REFERENCES subscription_plans(id),
  started_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at  TIMESTAMPTZ NOT NULL,
  status      sub_status NOT NULL DEFAULT 'active',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── REFRESH TOKENS ───────────────────────────────────────────────────────────

CREATE TABLE refresh_tokens (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash  TEXT NOT NULL UNIQUE,
  expires_at  TIMESTAMPTZ NOT NULL,
  revoked     BOOLEAN NOT NULL DEFAULT FALSE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── UPDATED_AT TRIGGERS ──────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_users_updated BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_wallets_updated BEFORE UPDATE ON wallets FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_transactions_updated BEFORE UPDATE ON transactions FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_services_updated BEFORE UPDATE ON services FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_orders_updated BEFORE UPDATE ON orders FOR EACH ROW EXECUTE FUNCTION update_updated_at();
