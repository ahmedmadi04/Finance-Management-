-- ============================================================
-- Migration 003: Stored Procedures for Atomic Financial Ops
-- All critical financial operations use these PostgreSQL functions
-- to guarantee ACID compliance with row-level locking.
-- ============================================================

-- ─── PROCESS DEPOSIT ─────────────────────────────────────────────────────────
-- Atomically credits wallet + creates transaction record.

CREATE OR REPLACE FUNCTION process_deposit(
  p_wallet_id       UUID,
  p_amount          NUMERIC,
  p_idempotency_key TEXT,
  p_gateway_ref     TEXT
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_txn transactions%ROWTYPE;
BEGIN
  -- Lock wallet row
  PERFORM id FROM wallets WHERE id = p_wallet_id FOR UPDATE;

  -- Credit balance
  UPDATE wallets
  SET balance = balance + p_amount
  WHERE id = p_wallet_id;

  -- Create transaction record
  INSERT INTO transactions (to_wallet_id, amount, commission, net_amount, type, status, idempotency_key, metadata)
  VALUES (
    p_wallet_id,
    p_amount,
    0,
    p_amount,
    'deposit',
    'completed',
    p_idempotency_key,
    jsonb_build_object('gateway_ref', p_gateway_ref)
  )
  RETURNING * INTO v_txn;

  RETURN row_to_json(v_txn);
END;
$$;

-- ─── PROCESS TRANSFER ────────────────────────────────────────────────────────
-- Atomically deducts from sender, credits net to recipient, credits commission to treasury.

CREATE OR REPLACE FUNCTION process_transfer(
  p_from_wallet_id      UUID,
  p_to_wallet_id        UUID,
  p_treasury_wallet_id  UUID,
  p_amount              NUMERIC,
  p_commission          NUMERIC,
  p_net_amount          NUMERIC,
  p_note                TEXT
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_txn transactions%ROWTYPE;
  v_from_balance NUMERIC;
BEGIN
  -- Lock both wallets in consistent order to prevent deadlocks
  PERFORM id FROM wallets WHERE id = LEAST(p_from_wallet_id, p_to_wallet_id) FOR UPDATE;
  PERFORM id FROM wallets WHERE id = GREATEST(p_from_wallet_id, p_to_wallet_id) FOR UPDATE;

  -- Check balance again inside transaction (double-check)
  SELECT balance INTO v_from_balance FROM wallets WHERE id = p_from_wallet_id;
  IF v_from_balance < p_amount THEN
    RAISE EXCEPTION 'Insufficient balance: have %, need %', v_from_balance, p_amount;
  END IF;

  -- Deduct from sender
  UPDATE wallets SET balance = balance - p_amount WHERE id = p_from_wallet_id;

  -- Credit net to recipient
  UPDATE wallets SET balance = balance + p_net_amount WHERE id = p_to_wallet_id;

  -- Credit commission to treasury
  IF p_commission > 0 THEN
    UPDATE wallets SET balance = balance + p_commission WHERE id = p_treasury_wallet_id;
  END IF;

  -- Create transaction record
  INSERT INTO transactions (from_wallet_id, to_wallet_id, amount, commission, net_amount, type, status, metadata)
  VALUES (
    p_from_wallet_id,
    p_to_wallet_id,
    p_amount,
    p_commission,
    p_net_amount,
    'transfer',
    'completed',
    jsonb_build_object('note', p_note)
  )
  RETURNING * INTO v_txn;

  RETURN row_to_json(v_txn);
END;
$$;

-- ─── PROCESS PAYMENT ─────────────────────────────────────────────────────────
-- Atomically deducts from buyer, credits net to provider, commission to treasury,
-- and creates both a transaction and an order record.

CREATE OR REPLACE FUNCTION process_payment(
  p_buyer_wallet_id     UUID,
  p_provider_wallet_id  UUID,
  p_treasury_wallet_id  UUID,
  p_service_id          UUID,
  p_buyer_user_id       UUID,
  p_amount              NUMERIC,
  p_commission          NUMERIC,
  p_net_amount          NUMERIC,
  p_note                TEXT
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_txn   transactions%ROWTYPE;
  v_order orders%ROWTYPE;
  v_buyer_balance NUMERIC;
BEGIN
  -- Lock wallets
  PERFORM id FROM wallets WHERE id = LEAST(p_buyer_wallet_id, p_provider_wallet_id) FOR UPDATE;
  PERFORM id FROM wallets WHERE id = GREATEST(p_buyer_wallet_id, p_provider_wallet_id) FOR UPDATE;

  -- Double-check balance
  SELECT balance INTO v_buyer_balance FROM wallets WHERE id = p_buyer_wallet_id;
  IF v_buyer_balance < p_amount THEN
    RAISE EXCEPTION 'Insufficient balance: have %, need %', v_buyer_balance, p_amount;
  END IF;

  -- Deduct from buyer
  UPDATE wallets SET balance = balance - p_amount WHERE id = p_buyer_wallet_id;

  -- Credit net to provider
  UPDATE wallets SET balance = balance + p_net_amount WHERE id = p_provider_wallet_id;

  -- Credit commission to treasury
  IF p_commission > 0 THEN
    UPDATE wallets SET balance = balance + p_commission WHERE id = p_treasury_wallet_id;
  END IF;

  -- Create transaction
  INSERT INTO transactions (from_wallet_id, to_wallet_id, amount, commission, net_amount, type, status, metadata)
  VALUES (
    p_buyer_wallet_id,
    p_provider_wallet_id,
    p_amount,
    p_commission,
    p_net_amount,
    'payment',
    'completed',
    jsonb_build_object('service_id', p_service_id, 'note', p_note)
  )
  RETURNING * INTO v_txn;

  -- Create order
  INSERT INTO orders (user_id, service_id, transaction_id, amount, status, note)
  VALUES (p_buyer_user_id, p_service_id, v_txn.id, p_amount, 'pending', p_note)
  RETURNING * INTO v_order;

  RETURN json_build_object(
    'transaction', row_to_json(v_txn),
    'order', row_to_json(v_order)
  );
END;
$$;

-- ─── PROCESS SUBSCRIPTION ────────────────────────────────────────────────────
-- Atomically deducts subscription fee and creates/renews a user subscription.

CREATE OR REPLACE FUNCTION process_subscription(
  p_user_id     UUID,
  p_wallet_id   UUID,
  p_plan_id     UUID,
  p_amount      NUMERIC,
  p_expires_at  TIMESTAMPTZ
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_sub user_subscriptions%ROWTYPE;
BEGIN
  -- Lock wallet
  PERFORM id FROM wallets WHERE id = p_wallet_id FOR UPDATE;

  -- Deduct subscription fee (free plans have 0 price, skip)
  IF p_amount > 0 THEN
    UPDATE wallets SET balance = balance - p_amount WHERE id = p_wallet_id;

    -- Log subscription payment transaction
    INSERT INTO transactions (from_wallet_id, amount, commission, net_amount, type, status, metadata)
    VALUES (
      p_wallet_id, p_amount, 0, p_amount, 'subscription', 'completed',
      jsonb_build_object('plan_id', p_plan_id)
    );
  END IF;

  -- Deactivate any existing active subscription
  UPDATE user_subscriptions SET status = 'expired' WHERE user_id = p_user_id AND status = 'active';

  -- Create new subscription
  INSERT INTO user_subscriptions (user_id, plan_id, expires_at, status)
  VALUES (p_user_id, p_plan_id, p_expires_at, 'active')
  RETURNING * INTO v_sub;

  RETURN row_to_json(v_sub);
END;
$$;
