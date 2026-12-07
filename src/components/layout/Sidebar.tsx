import Link from "next/link";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Overview" },
  { href: "/dashboard/contracts", label: "Contracts" },
  { href: "/dashboard/rules", label: "Rules" },
  { href: "/dashboard/alerts", label: "Alerts" },
  { href: "/dashboard/events", label: "Events" },
  { href: "/dashboard/defender", label: "Defender" },
  { href: "/dashboard/channels", label: "Channels" },
  { href: "/dashboard/quarantine", label: "Quarantine" },
  { href: "/dashboard/api-keys", label: "API Keys" },
  { href: "/dashboard/health", label: "Health" },
] as const;

export function Sidebar() {
  return (
    <aside className="w-60 border-r border-zinc-800 bg-zinc-950 p-4">
      <Link href="/" className="mb-6 block text-sm font-semibold tracking-wide">
        Soroban Watchtower
      </Link>
      <nav aria-label="Dashboard navigation" className="space-y-1">
        {NAV_ITEMS.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="block rounded-md px-3 py-2 text-sm text-zinc-300 hover:bg-zinc-900 hover:text-white"
          >
            {item.label}
          </Link>
        ))}
      </nav>
    </aside>
  );
}
