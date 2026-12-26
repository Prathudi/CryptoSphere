# 💎 CryptoSphere

A full-stack virtual crypto trading platform built to simulate real trading decisions — without real money.

Users start with **$10,000 virtual balance** and trade live cryptocurrency prices. The project focuses on three things most portfolio trackers ignore: **data integrity during trades, session security, and behavioral awareness**.

---

## Table of Contents

1. [Overview](#overview)
2. [Features](#features)
3. [Tech Stack and Why](#tech-stack-and-why)
4. [Getting Started](#getting-started)
5. [Behavioral Trading Coach](#behavioral-trading-coach)
6. [Future Scope](#future-scope)

---

## Overview

Most crypto portfolio projects stop at showing prices and a buy/sell button. This one goes further by asking:

- What happens if a buy and a wallet deduction don't both succeed? *(solved with DB transactions)*
- What if the session token expires mid-use? *(solved with silent refresh tokens)*
- What if the user is making an emotional trade? *(solved with the Behavioral Trading Coach)*

These are real engineering questions — and each one has a deliberate answer in the codebase.

---

## Features

- 🔐 Register and login with secure JWT authentication
- 💰 Virtual wallet — start with $10,000, deposit or withdraw anytime
- 📊 Live prices for top 100 cryptocurrencies
- 📈 Portfolio with profit and loss per coin and overall
- 🟢 Buy and sell at live market prices
- 📋 Full transaction history
- ⭐ Watchlist and price alerts
- 🧠 Behavioral Trading Coach — detects emotional trading patterns before execution
- 🌙 Dark and light mode

---

## Tech Stack and Why

| Layer | Choice | Reason |
|---|---|---|
| Frontend | React | Component-based UI, Context API for global state without Redux overhead |
| Backend | Node.js + Express | Lightweight, fast, fits well with a JSON-heavy API |
| Database | PostgreSQL | Financial data has clear relationships — relational structure with foreign keys enforces integrity automatically |
| Auth | JWT (access + refresh) | Short-lived access tokens (15 min) reduce exposure; refresh tokens (7 days) keep users logged in without compromising security |
| API | CoinGecko | Free, reliable, no API key required for the endpoints used |

**One specific decision worth noting:** Every buy and sell runs inside a PostgreSQL transaction (`BEGIN / COMMIT / ROLLBACK`). This ensures that if deducting the wallet balance succeeds but updating the portfolio fails — or vice versa — neither change persists. Money is never lost due to a partial failure.

---

## Getting Started

**Prerequisites:** Node.js, PostgreSQL

```bash
# Clone the repo
git clone https://github.com/Prathudi/CryptoSphere.git
cd CryptoSphere

# Backend
cd server
cp .env.example .env      # set DATABASE_URL and two different JWT secrets (see comments in the file)
npm install
npm run dev               # runs on port 5000

# Frontend
cd ../client
cp .env.example .env      # REACT_APP_API_URL=http://localhost:5000/api
npm install
npm start                 # runs on port 3000
```

Create a PostgreSQL database (local, or a free one on [Neon](https://neon.tech)) and run `server/db/schema.sql` against it to create the tables.

> **Note:** CryptoSphere is a simulation for learning and portfolio purposes. It uses virtual money only and is not financial advice.

---

## Deployment

| Part | Service | Notes |
| ---- | ------- | ----- |
| Database | Neon (PostgreSQL) | Run `server/db/schema.sql` once |
| Backend (`server/`) | Render (Web Service) | Build `npm install`, start `npm start`, health check `/health` |
| Frontend (`client/`) | Vercel | Set `REACT_APP_API_URL` to the Render URL + `/api` |

Required backend environment variables: `DATABASE_URL`, `JWT_SECRET`, `JWT_REFRESH_SECRET`, `NODE_ENV=production`, `CLIENT_URL` (the Vercel URL). See `server/.env.example`.

The free tiers sleep when idle, so the first request after a quiet period can take 30-60 seconds.

---

## Behavioral Trading Coach

**The problem:** Most retail crypto losses come from emotional decisions — panic selling during dips, buying after a rally, trading too frequently. No standard trading app addresses this.

**The solution:** A rule engine that sits between the user's intent and the trade execution. Before every buy or sell, the backend queries the user's transaction history and checks five behavioral patterns:

| Pattern | Trigger |
|---|---|
| 😰 Panic Sell | Selling at a loss within 48 hours of buying |
| 🚀 FOMO Buy | Buying a coin that is up more than 10% in 24 hours |
| ⚡ Overtrading | More than 5 trades in the last 24 hours |
| ⚠️ Concentration Risk | One asset exceeding 60% of total portfolio after this trade |
| 😤 Revenge Trading | Making a trade within 2 hours of a losing sell |

When a pattern is detected, a modal appears with a **behavioral score (0–100)** and a message written using the user's actual data — holding duration, loss percentage, trade count. Not generic text.

The user is never blocked. They can always proceed. The goal is one moment of reflection before an emotional decision.

> This concept is grounded in behavioral economics — the same "nudge" pattern used by investment platforms to reduce impulsive decisions.

---

## Future Scope

- Real-time price updates via WebSockets
- Portfolio allocation chart
- Email notifications for triggered price alerts
- Track behavioral score history over time

---

