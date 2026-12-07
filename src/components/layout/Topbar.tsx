import { LiveStatusIndicator } from "./LiveStatusIndicator";

export function Topbar() {
  return (
    <header className="flex h-14 items-center justify-between border-b border-zinc-800 px-6">
      <span className="text-sm font-medium text-zinc-400">
        Security Operations Console
      </span>
      <LiveStatusIndicator status="idle" />
    </header>
  );
}
