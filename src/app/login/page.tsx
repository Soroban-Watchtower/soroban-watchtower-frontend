import type { Metadata } from "next";
import { LoginGateway } from "./login-gateway";

export const metadata: Metadata = {
  title: "Operator Gateway",
  description:
    "Authenticate with a Soroban Watchtower Master Key, scoped sb_live_... API key, or Local Dev Mode.",
};

export default function LoginPage() {
  return <LoginGateway />;
}
