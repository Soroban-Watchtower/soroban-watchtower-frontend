export function ReplayActionButtons() {
  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        className="rounded-md bg-sky-500 px-3 py-1.5 text-xs font-medium text-zinc-950"
      >
        Replay
      </button>
      <button
        type="button"
        className="rounded-md border border-zinc-700 px-3 py-1.5 text-xs font-medium text-zinc-200"
      >
        Discard
      </button>
    </div>
  );
}
