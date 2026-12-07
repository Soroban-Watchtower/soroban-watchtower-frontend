import Link from "next/link";

export function Cta() {
  return (
    <section className="mx-auto max-w-6xl px-6 py-20 text-center">
      <h2 className="text-2xl font-semibold tracking-tight">
        Ready to protect your Soroban protocols?
      </h2>
      <div className="mt-6 flex items-center justify-center gap-4">
        <Link
          href="/dashboard"
          className="rounded-md bg-sky-500 px-5 py-2.5 text-sm font-medium text-zinc-950 hover:bg-sky-400"
        >
          Open Dashboard
        </Link>
        <Link
          href="/docs"
          className="rounded-md border border-zinc-700 px-5 py-2.5 text-sm font-medium text-zinc-200 hover:bg-zinc-900"
        >
          Read Docs
        </Link>
      </div>
    </section>
  );
}
