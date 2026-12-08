# Security Policy

## Supported Versions

Security patches and dependency updates are actively applied to the `main` branch and latest release builds of `soroban-watchtower-frontend`.

| Version | Supported |
| ------- | --------- |
| `main` (`0.1.x`) | :white_check_mark: |
| Older commits / forks | :x: |

## Reporting a Vulnerability

**Please do not report security vulnerabilities through public GitHub issues, discussions, or pull requests.**

If you discover a security vulnerability (such as XSS, CSRF, RBAC bypass, secret exposure, supply-chain compromise, or CSP bypass):

1. Use **GitHub Private Vulnerability Reporting** via the repository's **Security → Advisories → Report a vulnerability** page:
   - https://github.com/Soroban-Watchtower/soroban-watchtower-frontend/security/advisories/new
2. Include as much detail as possible:
   - Affected route, component, or dependency
   - Step-by-step reproduction instructions or proof-of-concept
   - Potential security impact and suggested remediation (if known)

### Response Targets
- **Acknowledgement**: within 48 hours
- **Initial triage & severity assessment**: within 5 business days
- **Fix & coordinated disclosure**: prioritized immediately for `HIGH` and `CRITICAL` issues

## Frontend Security Architecture

- **No hardcoded secrets**: Operator API keys (`sb_live_...` or Master Keys) are stored only in browser `sessionStorage` (`src/store/auth-store.ts`) and cleared automatically when the tab closes or on logout.
- **Strict HTTP security headers**: Configured in `next.config.ts` (`Content-Security-Policy`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, `Strict-Transport-Security`, and `poweredByHeader: false`).
- **Automated scanning**: Every push and pull request runs ClamAV malware scanning, Trivy filesystem vulnerability/secret/misconfiguration scanning, `npm audit --audit-level=high`, GitHub CodeQL JavaScript/TypeScript static analysis, and PR Dependency Review.
- **No private keys in frontend**: Soroban Guardian signing keys live exclusively on `soroban-watchtower-backend`; this frontend only displays public `G...` addresses and invokes authenticated REST/SSE endpoints.
