"use client";

import { useState, type ReactNode } from "react";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";
import { useLiveStream } from "@/hooks/use-live-stream";
import { useAuthStore } from "@/store/auth-store";

export interface DashboardShellProps {
  children: ReactNode;
}

/**
 * Persistent dashboard shell managing responsive mobile drawer state and
 * keeping the Watchtower SSE live stream active across dashboard routes.
 */
export function DashboardShell({ children }: DashboardShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const network = useAuthStore((state) => state.network);

  useLiveStream({
    enabled: isAuthenticated,
    filters: { network },
  });

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <Sidebar
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar onOpenMobileMenu={() => setMobileMenuOpen(true)} />
        <main className="flex-1 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
