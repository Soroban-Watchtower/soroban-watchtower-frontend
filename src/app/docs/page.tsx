import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Documentation",
  description: "Quickstart guide and OpenAPI / Swagger reference for Soroban Watchtower.",
};

export default function DocsPage() {
  return (
    <main className="mx-auto max-w-4xl px-6 py-12">
      <h1 className="text-3xl font-semibold tracking-tight">Documentation</h1>
      <p className="mt-2 text-zinc-400">
        Quickstart setup and OpenAPI / Swagger reference for Soroban Watchtower.
      </p>
    </main>
  );
}
