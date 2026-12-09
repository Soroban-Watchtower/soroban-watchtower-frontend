# Contributing to Soroban Watchtower Frontend

Thank you for your interest in contributing to **Soroban Watchtower Frontend**! Every bug report, feature PR, test, and documentation improvement helps make Stellar Soroban protocols safer.

By participating in this project, you agree to abide by our [Code of Conduct](CODE_OF_CONDUCT.md).

---

## Ways to Contribute

- **Pick up open issues**: Look for issues labeled `good first issue`, `help wanted`, `bug`, or `enhancement` in the [Issues](https://github.com/Soroban-Watchtower/soroban-watchtower-frontend/issues) tab.
- **Build new console modules**: Complete scaffolded routes (`/dashboard/events`, `/dashboard/quarantine`, `/dashboard/api-keys`, `/dashboard/health`, `/docs`) or Defender simulation workflows.
- **Add tests**: Unit tests in `tests/unit/` (formatters, Zod validators, API/SSE clients, stores) and E2E flows in `tests/e2e/`.
- **Report bugs & suggest features**: Open an issue with reproduction steps, expected vs. actual behavior, and screenshots if relevant.
- **Security vulnerabilities**: Never open public issues for security bugs — follow [SECURITY.md](SECURITY.md) instead.

---

## Local Development Setup

### Prerequisites
- **Node.js** `22+` (CI uses Node `24`)
- **npm** `10+`
- Optional: a local instance of `soroban-watchtower-backend` running on `http://localhost:4000`

### Steps

1. Fork the repository and clone your fork:
   ```bash
   git clone https://github.com/<your-username>/soroban-watchtower-frontend.git
   cd soroban-watchtower-frontend
   ```
2. Add the upstream remote and switch to the **`contributions`** integration branch:
   ```bash
   git remote add upstream https://github.com/Soroban-Watchtower/soroban-watchtower-frontend.git
   git fetch upstream
   git checkout -b contributions upstream/contributions
   ```
3. Create your feature branch from **`contributions`**:
   ```bash
   git checkout -b feat/<short-topic>
   ```
4. Install dependencies:
   ```bash
   npm ci
   ```
5. Copy the environment template:
   ```bash
   cp .env.example .env.local
   ```
6. Start the Next.js development server:
   ```bash
   npm run dev
   ```

---

## Coding Standards & Architecture Guidelines

- **Next.js 16 App Router**: Keep `page.tsx` and `layout.tsx` files as Server Components where possible, delegating interactive client state to `"use client"` components. Wrap dynamic `usePathname()` / `useSearchParams()` / async `params` usage in `<Suspense>` to keep `cacheComponents` prerendering clean.
- **TypeScript Strictness**: Avoid `any`. Reuse canonical domain types from `src/types/api.ts` and validation schemas from `src/lib/validators.ts`.
- **BigInt Precision**: Always use `formatStroops()` / `parseDecimalToStroops()` from `src/lib/formatters.ts` for stroops and `i128`/`u128` token amounts — never convert large stroop values via floating-point `Number()`.
- **HTTP & SSE Clients**: Use `apiFetch` / `apiClient` (`src/lib/api-client.ts`) and `SseClient` (`src/lib/sse-client.ts`) rather than raw `fetch` or `EventSource` calls so `x-api-key`, `x-request-id`, and RFC 7807 error parsing stay consistent.
- **No Hardcoded Secrets**: Never commit `.env.local`, API keys (`sb_live_...`), or Stellar secret seeds (`S...`).
- **Institutional Dark Theme**: Use semantic Tailwind tokens (`bg-background`, `bg-card`, `border-border`, `text-soroban`, `text-healthy`, `text-warning`, `text-critical`, `.font-ledger`) defined in `tailwind.config.ts` and `src/app/globals.css`.

---

## Branch & Commit Conventions

- **Base / Target Branch**: All contributor work **must** branch off and open Pull Requests against the **`contributions`** branch (never directly against `main`). Maintainers periodically review and merge `contributions` into `main` for releases.
- **Branch naming**: `feat/<short-topic>`, `fix/<short-topic>`, `chore/<short-topic>`, `docs/<short-topic>`
- **Conventional Commits**:
  - `feat(contracts): ...`
  - `fix(sse): ...`
  - `docs(readme): ...`
  - `test(formatters): ...`
  - `chore(ci): ...`

---

## Pull Request Checklist

Before opening a Pull Request, run all local checks and ensure they pass with zero errors:

```bash
npm run lint
npx next typegen
npm run typecheck
npm run build
```

When opening your PR:
- Set the **base branch** to **`contributions`** (`Soroban-Watchtower:contributions`).
- Reference the related issue (`Closes #<issue-number>`).
- Provide a clear summary of what changed and why.
- Include screenshots or short recordings for UI changes.
- Keep PRs focused and scoped to a single issue or feature.
