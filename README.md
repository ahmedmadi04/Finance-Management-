# FinPlatform API

> Production-ready **Smart Financial & Service Platform** REST API built with Node.js, Express, and Supabase (PostgreSQL).
>
> 🎯 **Project Purpose:** The primary goal of this project is to serve as a comprehensive learning resource on how to properly connect and integrate **Supabase** within a custom, secure Node.js backend to power a real-world, full-stack application.

[![Node.js](https://img.shields.io/badge/Node.js-20%20LTS-brightgreen)](https://nodejs.org/)
[![Express](https://img.shields.io/badge/Express-4.x-blue)](https://expressjs.com/)
[![Supabase](https://img.shields.io/badge/Database-Supabase%2FPostgreSQL-green)](https://supabase.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

---

## 🏗️ Architecture Overview

```
┌─────────────────────────────────────────────────────┐
│                   Client / Frontend                 │
└─────────────────────┬───────────────────────────────┘
                      │ HTTPS
┌─────────────────────▼───────────────────────────────┐
│              Express API (src/)                     │
│  ┌─────────┐ ┌──────────┐ ┌──────────────────────┐ │
│  │ Helmet  │ │   CORS   │ │   Rate Limiter       │ │
│  │ Logger  │ │ Compress │ │   Cookie Parser      │ │
│  └─────────┘ └──────────┘ └──────────────────────┘ │
│                                                     │
│  ┌──────────────────────────────────────────────┐   │
│  │              Modules (Clean Architecture)    │   │
│  │  auth │ users │ wallets │ transactions       │   │
│  │  services │ orders │ notifications │ subs    │   │
│  └──────────────────────────────────────────────┘   │
│                                                     │
│  ┌──────────────┐  ┌──────────┐  ┌─────────────┐   │
│  │ Cron Jobs    │  │  Cache   │  │   Winston   │   │
│  │ (node-cron)  │  │(node-cache│  │  Logging   │   │
│  └──────────────┘  └──────────┘  └─────────────┘   │
└─────────────────────┬───────────────────────────────┘
                      │ Supabase JS Client
┌─────────────────────▼───────────────────────────────┐
│         Supabase (PostgreSQL + Auth + Storage)      │
│  ┌─────────────────────────────────────────────┐   │
│  │  Stored Procedures (Atomic Transactions)    │   │
│  │  process_deposit | process_transfer         │   │
│  │  process_payment | process_subscription     │   │
│  └─────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────┘
```

---

## 🚀 Quick Start

### 1. Clone & Install

```bash
git clone https://github.com/your-org/finplatform-api.git
cd finplatform-api
npm install
```

### 2. Configure Environment

```bash
cp .env.example .env
# Edit .env with your Supabase and other credentials
```

### 3. Run Database Migrations

In your [Supabase SQL Editor](https://app.supabase.com), run in order:

```
migrations/001_initial_schema.sql
migrations/002_indexes.sql
migrations/003_stored_procedures.sql
```

### 4. Start Development Server

```bash
npm run dev
```

API available at: `http://localhost:3000`  
Swagger docs at: `http://localhost:3000/api/docs`

---

## 📁 Project Structure

```
src/
├── config/
│   ├── db.js              # Supabase client
│   ├── env.js             # Environment validation (Zod)
│   ├── passport.js        # JWT + Google OAuth strategies
│   └── swagger.js         # Swagger spec definition
│
├── middlewares/
│   ├── auth.middleware.js       # JWT authentication + role authorization
│   ├── validate.middleware.js   # Zod request validation
│   ├── logger.middleware.js     # Morgan HTTP logging
│   ├── error.middleware.js      # Global error + 404 handlers
│   └── rateLimiter.middleware.js # Rate limiting tiers
│
├── modules/               # Feature modules (routes/controller/service/schema)
│   ├── auth/
│   ├── users/
│   ├── wallets/
│   ├── transactions/
│   ├── services/
│   ├── orders/
│   ├── notifications/
│   └── subscriptions/
│
├── jobs/
│   ├── subscriptionRenewal.job.js  # Daily subscription renewal
│   └── walletCleanup.job.js        # Monthly stale lock release
│
├── utils/
│   ├── logger.js          # Winston logger
│   ├── response.js        # Standardized API responses
│   ├── commission.js      # Commission calculator
│   ├── cache.js           # node-cache wrapper
│   ├── email.js           # Nodemailer + templates
│   └── mockPayment.js     # Mock payment gateway
│
├── app.js                 # Express app factory
└── server.js              # HTTP server + graceful shutdown

migrations/
├── 001_initial_schema.sql     # Tables, ENUMs, constraints, seeds
├── 002_indexes.sql            # Performance indexes
└── 003_stored_procedures.sql  # Atomic PL/pgSQL functions
```

---

## 🔌 API Endpoints

| Module | Method | Endpoint | Auth | Description |
|--------|--------|----------|------|-------------|
| Auth | POST | `/api/auth/register` | — | Register new user |
| Auth | POST | `/api/auth/login` | — | Login |
| Auth | POST | `/api/auth/refresh` | — | Refresh access token |
| Auth | POST | `/api/auth/logout` | — | Logout |
| Auth | GET | `/api/auth/oauth/google` | — | Google OAuth |
| Users | GET | `/api/users/me` | JWT | Get profile |
| Users | PATCH | `/api/users/me` | JWT | Update profile |
| Users | GET | `/api/users` | Admin | List all users |
| Users | PATCH | `/api/users/:id/role` | Admin | Assign role |
| Wallets | GET | `/api/wallets/me` | JWT | Get wallet |
| Wallets | POST | `/api/wallets/deposit` | JWT | Deposit funds |
| Wallets | GET | `/api/wallets/transactions` | JWT | Transaction history |
| Transactions | POST | `/api/transactions/transfer` | JWT | Transfer to user |
| Transactions | POST | `/api/transactions/pay` | JWT | Pay for service |
| Transactions | GET | `/api/transactions/:id` | JWT | Audit trail |
| Services | GET | `/api/services` | — | Browse services |
| Services | POST | `/api/services` | Provider | Create service |
| Services | PATCH | `/api/services/:id` | Provider | Update service |
| Services | DELETE | `/api/services/:id` | Provider | Delete service |
| Orders | GET | `/api/orders` | JWT | My orders |
| Orders | PATCH | `/api/orders/:id/status` | Provider | Update status |
| Notifications | GET | `/api/notifications` | JWT | List notifications |
| Notifications | PATCH | `/api/notifications/:id/read` | JWT | Mark as read |
| Subscriptions | GET | `/api/subscriptions/plans` | — | List plans |
| Subscriptions | POST | `/api/subscriptions/subscribe` | JWT | Subscribe |

---

## 💰 Financial Architecture

### Atomic Transactions

All money movements use PostgreSQL stored procedures via `supabase.rpc()`, ensuring:

- **Row-level locking** prevents race conditions
- **ACID guarantees** — all or nothing
- **Deadlock prevention** via consistent lock ordering (LEAST/GREATEST)
- **Double-check balance** inside the transaction

### Commission System

- Default rate: **2.5%** (configurable via `COMMISSION_RATE` env var)
- Applied to: transfers, service payments
- Commission credited to treasury wallet (`PLATFORM_TREASURY_WALLET_ID`)
- Full audit trail stored in `transactions` table

### Idempotency

Deposits use idempotency keys (UUID) to prevent duplicate charges. Duplicate requests return the original transaction.

---

## 🔒 Security

| Feature | Implementation |
|---------|---------------|
| Password Hashing | bcrypt (12 rounds) |
| Access Tokens | JWT (15min expiry, Authorization header) |
| Refresh Tokens | JWT (7d), stored hashed (SHA-256), HttpOnly cookie, revocable |
| Rate Limiting | 100 req/15min general, 10/15min auth, 30/min financial |
| Input Validation | Zod schemas on all endpoints |
| Headers | Helmet.js (CSP, HSTS, etc.) |
| CORS | Origin allowlist with credentials |

---

## ⏰ Background Jobs

| Job | Schedule | Purpose |
|-----|----------|---------|
| Subscription Renewal | `0 8 * * *` (daily 8am) | Auto-renew or expire subscriptions |
| Wallet Cleanup | `0 0 1 * *` (monthly) | Release stale locked balances |

---

## 🐳 Docker

```bash
# Build and run
docker-compose up -d

# View logs
docker-compose logs -f api
```

---

## 📊 Subscription Plans (Default Seed Data)

| Plan | Price | Duration | Transfers/Day | Commission Discount |
|------|-------|----------|---------------|---------------------|
| Free | $0 | 30 days | 5 | 0% |
| Pro | $9.99 | 30 days | 50 | 1% |
| Business | $29.99 | 30 days | Unlimited | 2% |

---

## 🛠 Tech Stack Decisions

| Choice | Rationale |
|--------|-----------|
| **Express** | Lightweight, maximum control, production-proven |
| **Supabase** | Managed Postgres, built-in auth (optional), real-time, easy RPC |
| **Stored Procedures** | ACID-compliant financial ops without ORM overhead |
| **Zod** | Type-safe validation that works great in plain JS |
| **node-cache** | Zero-config in-memory cache; Redis-ready interface |
| **bcrypt (12 rounds)** | Optimal security/performance balance |
| **node-cron** | Zero-dependency, sufficient for this scale |
| **Winston** | Structured logging with multiple transports |

---

## 📝 License

MIT
# Finance-Management-
