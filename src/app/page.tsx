import { Hero } from "@/components/landing/Hero";
import { Architecture } from "@/components/landing/Architecture";
import { Features } from "@/components/landing/Features";
import { PricingOss } from "@/components/landing/PricingOss";
import { Cta } from "@/components/landing/Cta";

export default function LandingPage() {
  return (
    <main className="flex-1">
      <Hero />
      <Architecture />
      <Features />
      <PricingOss />
      <Cta />
    </main>
  );
}
