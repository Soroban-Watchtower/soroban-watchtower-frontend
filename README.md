# Soroban Watchtower Frontend

> **Sub-Second Threat Surveillance & Automated On-Chain Defense Console for Stellar Soroban.**

[![CI](https://github.com/Soroban-Watchtower/soroban-watchtower-frontend/actions/workflows/ci.yml/badge.svg)](https://github.com/Soroban-Watchtower/soroban-watchtower-frontend/actions/workflows/ci.yml)
[![Security Scan](https://github.com/Soroban-Watchtower/soroban-watchtower-frontend/actions/workflows/security.yml/badge.svg)](https://github.com/Soroban-Watchtower/soroban-watchtower-frontend/actions/workflows/security.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-06B6D4.svg)](LICENSE)
[![Next.js 16](https://img.shields.io/badge/Next.js-16.5-090D16.svg?logo=next.js)](https://nextjs.org/)
[![TypeScript 5](https://img.shields.io/badge/TypeScript-5-3178C6.svg?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)

---

## Overview

`soroban-watchtower-frontend` is the institutional dark-mode web console and public landing portal for **Soroban Watchtower**. It connects directly to [`soroban-watchtower-backend`](https://github.com/Soroban-Watchtower/soroban-watchtower-backend) over two transport layers:

1. **Authenticated REST API (`/api/v1/*`)** via `src/lib/api-client.ts`:
   - Injects `x-api-key` (or `Authorization: Bearer <token>`) dynamically from the `sessionStorage`-backed RBAC auth store.
   - Attaches unique `x-request-id` correlation IDs to every request.
   - Parses paginated `{ data, meta }` envelopes and RFC 7807 `application/problem+json` error responses (`ApiError`).
2. **Real-Time Server-Sent Events (`/api/v1/stream/*`)** via `src/lib/sse-client.ts`:
   - Auto-reconnecting native `EventSource` subscriptions to `/api/v1/stream/alerts`, `/api/v1/stream/events`, and `/api/v1/stream/telemetry` with `?api_key=...` and optional `?contractId=...&severity=...&network=...` filters.
   - Exponential backoff with ±20% jitter, 45-second keepalive watchdog, bounded 100-item Zustand ring buffers, TanStack Query cache invalidation, and Sonner toast alerts on incoming `CRITICAL` alerts and `defensive_action` events.

---

## Implemented Features

| Module | Route | Status & Capabilities |
| :--- | :--- | :--- |
| **Public Landing Page** | `/` | Sticky `Navbar`, `HeroSection` with interactive live terminal preview, `MetricsStrip`, 6-card `FeaturesGrid`, interactive 4-stage `ArchitectureFlow`, tabbed copyable `QuickstartSection` (Docker Compose / cURL / SSE JS), and `Footer`. |
| **Operator Gateway (Login)** | `/login` | Authenticate with Master Key or scoped `sb_live_...` key (`x-api-key` or `Bearer`), verified against `GET /api/v1/defender/status` (with `403` fallback to `GET /api/v1/contracts`), or enter **Local Dev Mode** when `API_KEY_AUTH_ENABLED=false`. |
| **Security Command Overview** | `/dashboard` | Live KPI Summary Cards (`Active Contracts`, `Critical Alerts (24h)`, `On-Chain Defenses Executed`, `Quarantined Events`, plus `/api/v1/stream/stats`), Recharts `OverviewCharts` (severity bar + event throughput area), and real-time `LiveAlertFeed` ticker. |
| **Monitored Contracts** | `/dashboard/contracts` | Searchable, filterable `ContractTable` with truncated `C...` StrKeys, copy + Stellar Expert links, `TESTNET`/`MAINNET` badges, RBAC-gated Active/Paused toggles (`PATCH`), delete confirmation (`DELETE`), and Zod-validated `RegisterContractModal` (`POST`). |
| **Contract Telemetry Detail** | `/dashboard/contracts/[id]` | Live `GET /api/v1/telemetry/:contractId` metrics (Outflow Volume, Outflow Velocity, Burst Rate, Ledger Cursor Lag), interactive Recharts `OutflowVelocityChart` (`5m`, `15m`, `1h`, `24h`), contract anomaly rules, and recent decoded events. |
| **Anomaly Rules & Policies** | `/dashboard/rules` | Filterable rules table by contract & detector (`LARGE_VALUE_TRANSFER`, `RAPID_DRAIN`, `EMERGENCY_PAUSE`, `FAILED_TX_BURST`), quick enable/disable switches, dynamic `RuleBuilderForm` with channel bindings, and collapsible `ActionPolicyEditor` (`simulationOnly` dry-run lock + `maxResourceFee`). |
| **Alerts Feed & Forensics** | `/dashboard/alerts` & `/dashboard/alerts/[id]` | Paginated alert feed filtered by `contractId`, `severity`, and `ruleId` seamlessly merged with live SSE alerts; detail forensics page with decoded SAC transfer amounts, Stellar Expert tx link, `DeliveryTimeline` (per-channel status + HTTP codes), and copyable metadata JSON. |
| **War-Room Channels** | `/dashboard/channels` | Manage Discord, Slack, Telegram, PagerDuty, and HMAC Webhook destinations with AES-256-GCM masked destination display, provider badges, delete confirmation, and type-aware `AddChannelModal`. |
| **Active Defender Command** | `/dashboard/defender` | `GuardianStatusCard` (Guardian `G...` public key, `LIVE ARMED` vs `EPHEMERAL SIMULATION` badge, Stellar network passphrase) and paginated On-Chain Execution Audit Table (`CONFIRMED`, `SIMULATED`, `DRY_RUN`, `FAILED`, tx hash, ledger, simulated fee, latency in ms). |
| **Scaffolded Console Routes** | `/docs`, `/dashboard/events`, `/dashboard/quarantine`, `/dashboard/api-keys`, `/dashboard/health` | Route pages, sidebar navigation, domain types, and starter hooks/components scaffolded and ready for upcoming module wiring. |

---

## Architecture

```mermaid
flowchart LR
  UI["Next.js 16 App Router UI\n(Landing + Dashboard Console)"]
  AUTH["Zustand Auth Store\n(sessionStorage · RBAC Scopes)"]
  RQ["TanStack Query v5\n(apiFetch · RFC 7807)"]
  SSE["SseClient + Stream Store\n(100-item Ring Buffer · Sonner)"]
  BE["soroban-watchtower-backend\n(REST /api/v1/* + SSE /api/v1/stream/*)"]

  UI --> AUTH
  UI --> RQ
  UI --> SSE
  AUTH -- "x-api-key / Bearer" --> RQ
  AUTH -- "?api_key=..." --> SSE
  RQ -- "HTTP JSON + x-request-id" --> BE
  BE -- "EventSource (alerts, events, telemetry)" --> SSE
```

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Framework** | Next.js `16.5.1` (App Router, Turbopack, `cacheComponents`), React `19.3.1` |
| **Language** | TypeScript `5` (strict mode) |
| **Styling & UI** | Tailwind CSS `4.3.3`, `shadcn/ui` (`base-nova`), `lucide-react`, `JetBrains Mono` + `Geist` |
| **Server State** | `@tanstack/react-query` `5` |
| **Client State** | `zustand` `5` (persisted `sessionStorage` auth + bounded SSE ring buffer) |
| **Forms & Validation** | `react-hook-form` `7`, `zod` `4`, `@hookform/resolvers` |
| **Charts & Toasts** | `recharts` `3`, `sonner` `2` |
| **Linting & Security** | ESLint `10` (`eslint-config-next`), HTTP security headers (`next.config.ts`), Gitleaks, CodeQL, Dependabot |

---

## Getting Started

### Prerequisites

- **Node.js** `22+` (CI runs Node `24`)
- **npm** `10+`
- A running instance of `soroban-watchtower-backend` (default `http://localhost:4000`)

### Local Setup

1. **Clone the repository:**
   ```bash
   git clone https://github.com/Soroban-Watchtower/soroban-watchtower-frontend.git
   cd soroban-watchtower-frontend
   ```

2. **Install dependencies:**
   ```bash
   npm ci
   ```

3. **Configure environment variables:**
   ```bash
   cp .env.example .env.local
   ```
   Edit `.env.local` if your backend runs on a different host/port.

4. **Start the development server:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) for the landing page or [http://localhost:3000/login](http://localhost:3000/login) to authenticate with an API key (or Local Dev Mode).

---

## Environment Variables (`.env.example`)

| Variable | Default | Description |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_API_BASE_URL` | `http://localhost:4000` | Base URL for `soroban-watchtower-backend` REST API and SSE streams (`/api/v1/stream/*`). Also included in the Next.js CSP `connect-src` directive. |
| `NEXT_PUBLIC_DEFAULT_NETWORK` | `TESTNET` | Default Stellar network (`TESTNET` or `MAINNET`) pre-selected in the auth store and login gateway. |
| `NEXT_PUBLIC_STELLAR_EXPERT_URL` | `https://stellar.expert/explorer` | Root Stellar Expert URL used to build contract, account, and transaction explorer links. |

---

## Available Scripts

Every script below is defined in `package.json`:

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start the Next.js development server with Turbopack. |
| `npm run build` | Build the optimized production Next.js bundle. |
| `npm run start` | Start the production Next.js server after `npm run build`. |
| `npm run lint` | Run ESLint (`eslint-config-next` + React Compiler rules). |
| `npm run typecheck` | Run strict TypeScript type-checking (`tsc --noEmit`). |

---

## Project Structure

```text
soroban-watchtower-frontend/
├── .github/
│   ├── dependabot.yml            # Weekly npm & GitHub Actions security updates
│   └── workflows/
│       ├── ci.yml                # Lint, typegen, typecheck, test, and production build
│       ├── cd.yml                # Build artifact + secret-gated Vercel production deploy
│       └── security.yml          # npm audit, Gitleaks, CodeQL, Dependency Review
├── public/                       # Static assets (logo.svg, og-image.png)
├── src/
│   ├── app/                      # Next.js 16 App Router pages & layouts
│   │   ├── layout.tsx            # Dark theme, Geist + JetBrains Mono, Providers
│   │   ├── page.tsx              # Public Landing Page
│   │   ├── login/                # Operator API Key Gateway & Local Dev Mode
│   │   ├── docs/                 # Documentation route (scaffolded)
│   │   └── dashboard/            # Persistent DashboardShell + feature routes
│   ├── components/               # Domain components (landing, layout, charts, contracts, rules, alerts, channels, defender, events, quarantine, ui)
│   ├── hooks/                    # TanStack Query & SSE hooks
│   ├── lib/                      # api-client, sse-client, formatters, validators, stellar-explorer, utils
│   ├── store/                    # Zustand stores (auth-store, stream-store)
│   └── types/                    # Backend-aligned TypeScript domain types (api.ts)
├── tests/                        # Scaffolded unit/ and e2e/ test directories
├── .env.example                  # Environment variable template
├── .gitleaks.toml                # Custom Gitleaks rules for sb_live_ & Stellar S... seeds
├── next.config.ts                # Next.js 16 config + strict HTTP security headers
├── tailwind.config.ts            # Institutional dark-mode security palette
├── SECURITY.md                   # Responsible vulnerability disclosure policy
└── LICENSE                       # MIT License
```

---

## Testing & Production Build

Run the full verification suite locally before opening a pull request:

```bash
npm run lint
npx next typegen
npm run typecheck
npm run build
```

> **Note on Tests:** `tests/unit/` and `tests/e2e/` are scaffolded for unit and end-to-end test suites; CI runs `npm test --if-present` so new test runners execute automatically once added to `package.json`.

---

## Deployment

### Vercel (Automated via `.github/workflows/cd.yml`)

Push to `main` or publish a `v*` tag to build and deploy. Configure the following GitHub Repository Secrets to activate automated Vercel deployment (if omitted, the deploy step skips gracefully):

- `VERCEL_TOKEN`
- `VERCEL_ORG_ID`
- `VERCEL_PROJECT_ID`

Optionally set repository variables `NEXT_PUBLIC_API_BASE_URL`, `NEXT_PUBLIC_DEFAULT_NETWORK`, and `NEXT_PUBLIC_STELLAR_EXPERT_URL`.

### Self-Hosted Node.js / Docker

```bash
npm ci
NEXT_PUBLIC_API_BASE_URL=https://api.watchtower.example.com \
NEXT_PUBLIC_DEFAULT_NETWORK=MAINNET \
npm run build
npm run start
```

---

## Security

See [SECURITY.md](SECURITY.md) for responsible vulnerability disclosure, HTTP security headers, and automated security scanning details.

## Contributing

1. Fork the repository and create a feature branch (`git checkout -b feat/your-feature`).
2. Follow the existing TypeScript, Tailwind CSS v4, and ESLint conventions.
3. Verify `npm run lint`, `npm run typecheck`, and `npm run build` pass with zero errors.
4. Open a pull request with a clear description of the changes.

## License

Released under the [MIT License](LICENSE).
