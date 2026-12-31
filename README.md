# POS Terminal

A full-stack point-of-sale application for a single retail till: sales/checkout, dashboard analytics, product catalog, transaction ledger, inventory with audit trail, customer loyalty, reports, internal staff chat, and business/email settings.

Implemented from a [Claude Design](https://claude.ai/design) prototype (`POS Terminal.dc.html`) as a real two-tier app:

- **Backend** — Node.js + TypeScript + Express, layered Controller → Service → Repository, MySQL via parameterized SQL (`mysql2`), JWT auth.
- **Frontend** — React + Vite + TypeScript + Tailwind CSS.

## Stack

| Layer | Tech |
|---|---|
| Frontend | React 18, Vite, TypeScript, Tailwind CSS, Zustand, React Router |
| Backend | Node.js, Express, TypeScript, mysql2, JWT (access + refresh), Zod, bcrypt, Nodemailer |
| Database | MySQL 8 |

## Project layout

```
backend/    Node + TS API — see backend/src/{controllers,services,repositories}
frontend/   Vite + React + TS + Tailwind app — see frontend/src/{pages,components,services}
docker-compose.yml   local MySQL for dev (no Docker needed for the app itself)
```

## Getting started

1. **Database** — either run the bundled MySQL container:

   ```
   docker compose up -d mysql
   ```

   or point `backend/.env` at any MySQL 8 instance you already have.

2. **Backend**

   ```
   cd backend
   cp .env.example .env   # adjust DB_* / JWT_* as needed
   npm install
   npm run migrate
   npm run seed            # loads the same sample data as the original prototype
   npm run dev              # http://localhost:4000
   ```

3. **Frontend**

   ```
   cd frontend
   cp .env.example .env
   npm install
   npm run dev               # http://localhost:5173
   ```

   Or from the repo root, once both `.env` files exist: `npm install && npm run dev` runs both together. `npm run dev:all` also starts the MySQL container first, waits until it is healthy and applies any new migrations (Docker must be running).

## Deploying online (Render, one free web service)

The backend serves the built frontend, so the whole app runs as **one** Render web service and the API is same-origin (`/api`).

- **Build command:** `npm ci --include=dev && npm run build`
- **Start command:** `node backend/dist/index.js`
- **Health check:** `/healthz`

On start the server applies migrations, creates its JWT signing secrets in the database (unless `JWT_SECRET` / `JWT_REFRESH_SECRET` are set), and, if the database is empty and `SEED_PASSWORD` is set, loads the sample data with every demo account using that password. It never reseeds a database that already has staff.

Environment variables to set on the service:

| Key | Value |
|---|---|
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | from your MySQL provider |
| `DB_SSL` | `true` for hosted MySQL (Aiven, TiDB Cloud, …) |
| `DB_SSL_CA` | only if your provider gives you a CA certificate (paste the PEM text) |
| `SEED_PASSWORD` | the password for the sample staff accounts (not `till-2026`) |
| `CORS_ORIGIN` | the site's own URL |

## Sign in

Seeded staff accounts (password `till-2026` for all, and each has to choose their own at first sign-in):

| Email | Role |
|---|---|
| r.vasquez@meridian.co | manager |
| d.okafor@meridian.co | cashier |
| a.whitfield@meridian.co | admin |
| s.pham@meridian.co | viewer |

Role determines which screens are visible (nav) and which API routes are reachable (enforced server-side too) — see `backend/src/types/roles.ts` / `frontend/src/utils/roles.ts`.

New staff get a one-off temporary password, shown once to whoever adds them. Managers and admins can reset passwords in Settings, under Staff. If nobody can sign in, run `npm run reset-password -- someone@example.com` from the repo root.

## Notes

- Backups: a full copy of the database is saved once a day while the server runs, on startup if that day's is missing, and before any database update. They go in `backups/` (or `BACKUP_DIR`), and the last 30 daily ones are kept. Admins can make and download them in Settings. To put one back, stop the server and run `npm run restore`, which lists them, then `npm run restore -- <name>`. The current data is saved first. Backups contain customer details and password hashes, so keep them private. On a host without a permanent disk, such as a basic Render service, the folder is wiped at each deploy: attach a disk and set `BACKUP_DIR` to it, or use your database provider's backups.
- Activity: refunds, discounts, product, stock, staff and settings changes are recorded with who and when. Only admins see it, and nothing in the app can edit it.
- Costs: each sale keeps the cost at that moment. Receiving stock sets a product's cost to the average of what was there and what arrived. Sales from before this was added use today's cost.
- Refunds: any part of a sale can be refunded, with its share of discount, tax and loyalty points. It counts against the day of the sale in reports, and against the open till of whoever pays it out.
- Cash-up: each cashier opens a till with a starting amount and closes it with a count. Expected cash is opening cash plus cash sales, less cash refunds paid from that till, and is only shown after counting. Sales made with no till open aren't part of any cash-up.
- Analytics compares each period with the one before it. Profit is an estimate: it uses current cost prices, because the cost at the time of sale isn't recorded, and leaves out keyed-in items. **Present** shows the charts full screen; animations respect the device's reduced-motion setting.
- Held sales live in the browser (`pos-held` in local storage), so they stay on that device. Resuming one uses current prices and stock.
- AI features (Ask AI, report summaries, restock advice) use Groq and need `GROQ_API_KEY` in `backend/.env`; everything else works without it. Sales, stock and prices are sent to Groq, never customer or staff names. Reorder quantities are calculated in `backend/src/utils/restock.ts`, not by the AI.
- Checkout, refunds, and stock adjustments run inside real DB transactions (`backend/src/services/transactionService.ts`) so stock, the ledger, and loyalty points never drift apart.
- Outbound email (test send, receipt email) uses whatever SMTP host is configured under Settings → Email; without one configured it returns a descriptive failure instead of throwing.
- No Redis/rate-limiter-flexible in this MVP — login has a lightweight in-memory rate limit instead; see the trade-off note in `backend/src/routes/auth.routes.ts`.
