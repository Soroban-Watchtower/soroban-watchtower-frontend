"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  ArchiveRestore,
  BellRing,
  FileCode2,
  HeartPulse,
  KeyRound,
  LayoutDashboard,
  Lock,
  ShieldAlert,
  SlidersHorizontal,
  Webhook,
  X,
  type LucideIcon,
} from "lucide-react";
import { useAuthStore, matchScope } from "@/store/auth-store";
import { useStreamStore } from "@/store/stream-store";
import type { ApiKeyScope } from "@/types/api";

export interface DashboardNavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  exact?: boolean;
  requiredScope?: ApiKeyScope;
}

export const DASHBOARD_NAV_ITEMS: DashboardNavItem[] = [
  {
    href: "/dashboard",
    label: "Overview",
    icon: LayoutDashboard,
    exact: true,
    requiredScope: "read:telemetry",
  },
  {
    href: "/dashboard/contracts",
    label: "Contracts",
    icon: FileCode2,
    requiredScope: "read:contracts",
  },
  {
    href: "/dashboard/rules",
    label: "Rules",
    icon: SlidersHorizontal,
    requiredScope: "read:rules",
  },
  {
    href: "/dashboard/alerts",
    label: "Alerts",
    icon: BellRing,
    requiredScope: "read:alerts",
  },
  {
    href: "/dashboard/events",
    label: "Events",
    icon: Activity,
    requiredScope: "read:events",
  },
  {
    href: "/dashboard/defender",
    label: "Active Defender",
    icon: ShieldAlert,
    requiredScope: "read:defender",
  },
  {
    href: "/dashboard/channels",
    label: "Channels",
    icon: Webhook,
    requiredScope: "read:channels",
  },
  {
    href: "/dashboard/quarantine",
    label: "Quarantine",
    icon: ArchiveRestore,
    requiredScope: "read:quarantine",
  },
  {
    href: "/dashboard/api-keys",
    label: "API Keys",
    icon: KeyRound,
    requiredScope: "admin:keys",
  },
  {
    href: "/dashboard/health",
    label: "System Health",
    icon: HeartPulse,
  },
];

export interface SidebarProps {
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const scopes = useAuthStore((state) => state.scopes);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const keyLabel = useAuthStore((state) => state.keyLabel);
  const unreadCriticalCount = useStreamStore(
    (state) => state.unreadCriticalCount
  );

  return (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      {/* Brand Header */}
      <div className="flex h-14 items-center justify-between border-b border-sidebar-border px-4">
        <Link
          href="/dashboard"
          onClick={onNavigate}
          className="flex items-center gap-2.5"
        >
          <Image
            src="/logo.svg"
            alt="Soroban Watchtower logo"
            width={28}
            height={28}
            className="h-7 w-7 rounded-md"
          />
          <div className="flex flex-col leading-none">
            <span className="text-sm font-semibold tracking-tight text-foreground">
              Watchtower
            </span>
            <span className="font-ledger mt-0.5 text-[10px] uppercase tracking-widest text-soroban">
              Command Console
            </span>
          </div>
        </Link>

        {onNavigate && (
          <button
            type="button"
            onClick={onNavigate}
            aria-label="Close navigation sidebar"
            className="rounded-md p-1.5 text-muted-foreground hover:bg-sidebar-accent hover:text-foreground lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Navigation List */}
      <nav
        aria-label="Dashboard navigation"
        className="flex-1 space-y-1 overflow-y-auto px-3 py-4"
      >
        {DASHBOARD_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = item.exact
            ? pathname === item.href
            : pathname === item.href || pathname.startsWith(`${item.href}/`);
          const isRestricted =
            isAuthenticated &&
            item.requiredScope &&
            !matchScope(scopes, item.requiredScope);

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              aria-current={isActive ? "page" : undefined}
              className={`group flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                isActive
                  ? "bg-soroban/15 text-soroban ring-1 ring-soroban/30"
                  : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
              }`}
            >
              <span className="flex items-center gap-2.5 truncate">
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    isActive
                      ? "text-soroban"
                      : "text-muted-foreground group-hover:text-foreground"
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </span>

              {item.href === "/dashboard/alerts" && unreadCriticalCount > 0 ? (
                <span className="font-ledger rounded-full bg-critical/20 px-1.5 py-0.5 text-[10px] font-semibold text-critical ring-1 ring-critical/40">
                  {unreadCriticalCount > 99 ? "99+" : unreadCriticalCount}
                </span>
              ) : isRestricted ? (
                <Lock
                  aria-label="Restricted by API key scope"
                  className="h-3.5 w-3.5 shrink-0 text-muted-foreground/60"
                />
              ) : null}
            </Link>
          );
        })}
      </nav>

      {/* Operator Session Footer */}
      <div className="border-t border-sidebar-border p-3">
        <div className="rounded-lg border border-border bg-obsidian/70 px-3 py-2.5 text-xs">
          <p className="font-ledger text-[10px] uppercase tracking-wider text-muted-foreground">
            Active Operator
          </p>
          <p className="mt-0.5 truncate font-medium text-foreground">
            {isAuthenticated
              ? (keyLabel ?? "Authenticated Key")
              : "Unauthenticated"}
          </p>
          <p className="font-ledger mt-1 text-[10px] text-muted-foreground">
            {isAuthenticated
              ? scopes.includes("*")
                ? "Scopes: * (Full Access)"
                : `Scopes: ${scopes.length} granted`
              : "Sign in at /login"}
          </p>
        </div>
      </div>
    </div>
  );
}

export function Sidebar({ mobileOpen = false, onCloseMobile }: SidebarProps) {
  return (
    <>
      {/* Persistent Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-sidebar-border lg:sticky lg:top-0 lg:block lg:h-screen">
        <SidebarContent />
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <button
            type="button"
            aria-label="Close sidebar backdrop"
            onClick={onCloseMobile}
            className="fixed inset-0 bg-obsidian/75 backdrop-blur-xs"
          />
          <aside className="relative z-10 w-64 max-w-[80vw] border-r border-sidebar-border shadow-2xl">
            <SidebarContent onNavigate={onCloseMobile} />
          </aside>
        </div>
      )}
    </>
  );
}
