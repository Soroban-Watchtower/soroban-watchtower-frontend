import { Navbar } from "@/components/landing/Navbar";
import { HeroSection } from "@/components/landing/HeroSection";
import { MetricsStrip } from "@/components/landing/MetricsStrip";
import { Architecture } from "@/components/landing/Architecture";
import { Features } from "@/components/landing/Features";
import { PricingOss } from "@/components/landing/PricingOss";
import { Cta } from "@/components/landing/Cta";

export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <Navbar />
      <main className="flex-1">
        <HeroSection />
        <MetricsStrip />
        <div id="features" className="scroll-mt-16">
          <Features />
        </div>
        <div id="architecture" className="scroll-mt-16">
          <Architecture />
        </div>
        <div id="active-defense" className="scroll-mt-16">
          <PricingOss />
        </div>
        <Cta />
      </main>
    </div>
  );
}
