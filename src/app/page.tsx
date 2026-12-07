import { Navbar } from "@/components/landing/Navbar";
import { HeroSection } from "@/components/landing/HeroSection";
import { MetricsStrip } from "@/components/landing/MetricsStrip";
import { ArchitectureFlow } from "@/components/landing/ArchitectureFlow";
import { FeaturesGrid } from "@/components/landing/FeaturesGrid";
import { QuickstartSection } from "@/components/landing/QuickstartSection";
import { PricingOss } from "@/components/landing/PricingOss";
import { Cta } from "@/components/landing/Cta";
import { Footer } from "@/components/landing/Footer";

export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <Navbar />
      <main className="flex-1">
        <HeroSection />
        <MetricsStrip />
        <div id="features" className="scroll-mt-16">
          <FeaturesGrid />
        </div>
        <div id="architecture" className="scroll-mt-16">
          <ArchitectureFlow />
        </div>
        <div id="active-defense" className="scroll-mt-16">
          <PricingOss />
        </div>
        <QuickstartSection />
        <Cta />
      </main>
      <Footer />
    </div>
  );
}
