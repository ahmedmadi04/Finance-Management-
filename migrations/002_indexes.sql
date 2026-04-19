-- ============================================================
-- Migration 002: Performance Indexes
-- ============================================================

-- Users
CREATE INDEX idx_users_email ON users (email);
CREATE INDEX idx_users_role ON users (role);
CREATE INDEX idx_users_is_active ON users (is_active);

-- Wallets
CREATE INDEX idx_wallets_balance ON wallets (balance);

-- Transactions
CREATE INDEX idx_transactions_from_wallet ON transactions (from_wallet_id);
CREATE INDEX idx_transactions_to_wallet ON transactions (to_wallet_id);
CREATE INDEX idx_transactions_status ON transactions (status);
CREATE INDEX idx_transactions_type ON transactions (type);
CREATE INDEX idx_transactions_created_at ON transactions (created_at DESC);
CREATE INDEX idx_transactions_idempotency ON transactions (idempotency_key) WHERE idempotency_key IS NOT NULL;

-- Services
CREATE INDEX idx_services_provider ON services (provider_id);
CREATE INDEX idx_services_category ON services (category);
CREATE INDEX idx_services_is_active ON services (is_active);
CREATE INDEX idx_services_price ON services (price);

-- Orders
CREATE INDEX idx_orders_user ON orders (user_id);
CREATE INDEX idx_orders_service ON orders (service_id);
CREATE INDEX idx_orders_status ON orders (status);
CREATE INDEX idx_orders_created_at ON orders (created_at DESC);

-- Notifications
CREATE INDEX idx_notifications_user ON notifications (user_id);
CREATE INDEX idx_notifications_is_read ON notifications (is_read);
CREATE INDEX idx_notifications_created_at ON notifications (created_at DESC);

-- User Subscriptions
CREATE INDEX idx_user_subs_user ON user_subscriptions (user_id);
CREATE INDEX idx_user_subs_status ON user_subscriptions (status);
CREATE INDEX idx_user_subs_expires_at ON user_subscriptions (expires_at);

-- Refresh Tokens
CREATE INDEX idx_refresh_tokens_user ON refresh_tokens (user_id);
CREATE INDEX idx_refresh_tokens_token_hash ON refresh_tokens (token_hash);
CREATE INDEX idx_refresh_tokens_expires ON refresh_tokens (expires_at) WHERE revoked = FALSE;
