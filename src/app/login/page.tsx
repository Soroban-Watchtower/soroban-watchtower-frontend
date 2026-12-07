import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Sign In",
  description: "Authenticate with a Soroban Watchtower API key or Master key.",
};

export default function LoginPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6 py-12">
      <h1 className="text-2xl font-semibold tracking-tight">Watchtower Access</h1>
      <p className="mt-2 text-sm text-zinc-400">
        Enter your API key or Master key to access the security command dashboard.
      </p>
    </main>
  );
}
