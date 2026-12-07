import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Scale } from "lucide-react";
import { DEFAULT_API_BASE_URL } from "@/lib/api-client";

const SWAGGER_DOCS_URL = `${DEFAULT_API_BASE_URL}/docs`;

const PLATFORM_LINKS = [
  { label: "Launch Dashboard", href: "/dashboard", external: false },
  { label: "Operator Gateway", href: "/login", external: false },
  { label: "Quickstart Docs", href: "/docs", external: false },
  { label: "Swagger / OpenAPI (/docs)", href: SWAGGER_DOCS_URL, external: true },
] as const;

const ECOSYSTEM_LINKS = [
  { label: "Stellar Developers", href: "https://developers.stellar.org" },
  {
    label: "Soroban Smart Contracts",
    href: "https://developers.stellar.org/docs/build/smart-contracts/overview",
  },
  { label: "Stellar Expert Explorer", href: "https://stellar.expert/explorer" },
  { label: "Stellar Network Status", href: "https://status.stellar.org" },
] as const;

const GITHUB_ORG_LINKS = [
  {
    label: "Soroban-Watchtower Org",
    href: "https://github.com/Soroban-Watchtower",
  },
  {
    label: "Frontend Repository",
    href: "https://github.com/Soroban-Watchtower/soroban-watchtower-frontend",
  },
  {
    label: "Backend Repository",
    href: "https://github.com/Soroban-Watchtower/soroban-watchtower-backend",
  },
  {
    label: "Apache-2.0 License",
    href: "https://www.apache.org/licenses/LICENSE-2.0",
  },
] as const;

export function Footer() {
  return (
    <footer className="border-t border-border bg-obsidian text-foreground">
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-12">
          {/* Brand Column */}
          <div className="space-y-4 lg:col-span-4">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <Image
                src="/logo.svg"
                alt="Soroban Watchtower logo"
                width={32}
                height={32}
                className="h-8 w-8 rounded-lg"
              />
              <div className="flex flex-col leading-none">
                <span className="text-sm font-semibold tracking-tight text-foreground">
                  Soroban <span className="text-soroban">Watchtower</span>
                </span>
                <span className="font-ledger mt-0.5 text-[10px] uppercase tracking-widest text-muted-foreground">
                  Security Sentinel
                </span>
              </div>
            </Link>

            <p className="max-w-xs text-xs leading-relaxed text-muted-foreground">
              Open-source real-time threat surveillance, XDR event decoding, and
              automated circuit-breaker defense for Stellar Soroban protocols.
            </p>

            <a
              href="https://www.apache.org/licenses/LICENSE-2.0"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1 font-ledger text-[11px] text-muted-foreground transition-colors hover:border-soroban/40 hover:text-foreground"
            >
              <Scale className="h-3.5 w-3.5 text-soroban" />
              <span>Apache-2.0 Licensed</span>
            </a>
          </div>

          {/* Platform & Docs */}
          <div className="lg:col-span-2">
            <h2 className="font-ledger text-xs font-semibold uppercase tracking-wider text-foreground">
              Platform
            </h2>
            <ul className="mt-4 space-y-2.5 text-xs text-muted-foreground">
              {PLATFORM_LINKS.map((item) => (
                <li key={item.label}>
                  {item.external ? (
                    <a
                      href={item.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 transition-colors hover:text-soroban"
                    >
                      <span>{item.label}</span>
                      <ArrowUpRight className="h-3 w-3" />
                    </a>
                  ) : (
                    <Link
                      href={item.href}
                      className="transition-colors hover:text-soroban"
                    >
                      {item.label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </div>

          {/* Stellar / Soroban Ecosystem */}
          <div className="lg:col-span-3">
            <h2 className="font-ledger text-xs font-semibold uppercase tracking-wider text-foreground">
              Stellar &amp; Soroban
            </h2>
            <ul className="mt-4 space-y-2.5 text-xs text-muted-foreground">
              {ECOSYSTEM_LINKS.map((item) => (
                <li key={item.label}>
                  <a
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 transition-colors hover:text-soroban"
                  >
                    <span>{item.label}</span>
                    <ArrowUpRight className="h-3 w-3" />
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* GitHub Organization */}
          <div className="lg:col-span-3">
            <h2 className="font-ledger text-xs font-semibold uppercase tracking-wider text-foreground">
              GitHub Organization
            </h2>
            <ul className="mt-4 space-y-2.5 text-xs text-muted-foreground">
              {GITHUB_ORG_LINKS.map((item) => (
                <li key={item.label}>
                  <a
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 transition-colors hover:text-soroban"
                  >
                    <span>{item.label}</span>
                    <ArrowUpRight className="h-3 w-3" />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Bottom Legal & Status Row */}
        <div className="mt-12 flex flex-col items-start justify-between gap-3 border-t border-border/80 pt-6 text-xs text-muted-foreground sm:flex-row sm:items-center">
          <p>
            Soroban Watchtower Contributors. Released under the Apache-2.0
            License.
          </p>
          <span className="font-ledger inline-flex items-center gap-2 text-[11px] text-muted-foreground">
            <span className="h-2 w-2 rounded-full bg-healthy" />
            STELLAR TESTNET &amp; MAINNET READY
          </span>
        </div>
      </div>
    </footer>
  );
}
