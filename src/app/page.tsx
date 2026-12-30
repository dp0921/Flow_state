import { ClosingSection } from "@/components/landing/ClosingSection";
import { FeaturePanels } from "@/components/landing/FeaturePanels";
import { HeroSection } from "@/components/landing/HeroSection";
import { LandingNav } from "@/components/landing/LandingNav";
import { StarryBackdrop } from "@/components/landing/StarryBackdrop";
import { PlannerProvider } from "@/store/PlannerContext";

export default function HomePage() {
  return (
    <PlannerProvider forceDemo>
      <div className="relative min-h-screen overflow-x-hidden">
        <StarryBackdrop />
        <LandingNav />
        <main>
          <HeroSection />
          <FeaturePanels />
          <ClosingSection />
        </main>
      </div>
    </PlannerProvider>
  );
}
