import type { Metadata } from "next";
import { DefenderView } from "./defender-view";

export const metadata: Metadata = {
  title: "Active Defender",
};

export default function DefenderPage() {
  return <DefenderView />;
}
