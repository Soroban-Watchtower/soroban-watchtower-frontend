"use client";

import { usePathname, useRouter } from "next/navigation";
import { Globe, LogOut, Menu } from "lucide-react";
import { toast } from "sonner";
import { LiveStatusIndicator } from "./LiveStatusIndicator";
import { DASHBOARD_NAV_ITEMS } from "./Sidebar";
import { useAuthStore } from "@/store/auth-store";
import { useStreamStore } from "@/store/stream-store";

export interface TopbarProps {
  onOpenMobileMenu?: () => void;
}

function getRouteTitle(pathname: string): string {
  const matched = DASHBOARD_NAV_ITEMS.find((item) =>
    item.exact
      ? pathname === item.href
      : pathname === item.href || pathname.startsWith(`${item.href}/`)
  );
  return matched?.label ?? "Security Operations Console";
}

export function Topbar({ onOpenMobileMenu }: TopbarProps) {
  const pathname = usePathname();
  const router = useRouter();

  const network = useAuthStore((state) => state.network);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const clearSession = useAuthStore((state) => state.clearSession);

  const connectionStatus = useStreamStore((state) => state.connectionStatus);
  const resetStream = useStreamStore((state) => state.reset);

  const pageTitle = getRouteTitle(pathname);
  const isMainnet = network === "MAINNET";

  function handleLogout(): void {
    clearSession();
    resetStream();
    toast.info("API key session cleared", {
      description: "Signed out of Soroban Watchtower.",
    });
    router.push("/login");
  }

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-4 border-b border-border bg-obsidian/90 px-4 backdrop-blur-md sm:px-6">
      {/* Left: Mobile Sidebar Trigger + Current Section Title */}
      <div className="flex min-w-0 items-center gap-3">
        {onOpenMobileMenu && (
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation sidebar"
            className="inline-flex items-center justify-center rounded-lg border border-border bg-card p-1.5 text-muted-foreground hover:text-foreground lg:hidden"
          >
            <Menu className="h-4 w-4" />
          </button>
        )}
        <div className="min-w-0">
          <h1 className="truncate text-sm font-semibold tracking-tight text-foreground">
            {pageTitle}
          </h1>
        </div>
      </div>

      {/* Right: Live SSE Pulse, Active Network Badge, API Key Logout */}
      <div className="flex shrink-0 items-center gap-2.5">
        <LiveStatusIndicator status={connectionStatus} />

        {/* Active Network Badge (TESTNET / MAINNET) */}
        <span
          title={`Active Stellar Network: ${network}`}
          className={`font-ledger inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold tracking-wide ${
            isMainnet
              ? "border-healthy/40 bg-healthy/10 text-healthy"
              : "border-warning/40 bg-warning/10 text-warning"
          }`}
        >
          <Globe className="h-3 w-3" />
          <span>{network}</span>
        </span>

        {/* API Key Logout Button */}
        <button
          type="button"
          onClick={handleLogout}
          title={
            isAuthenticated
              ? "Clear API key session and sign out"
              : "Return to API Key Gateway"
          }
          className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:border-critical/40 hover:bg-critical/10 hover:text-critical"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Logout</span>
        </button>
      </div>
    </header>
  );
}
