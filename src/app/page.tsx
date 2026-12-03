import CtaSection from "@/components/landing/cta-section";
import FaqSection from "@/components/landing/faq-section";
import FeaturesCarousel from "@/components/landing/features-carousel";
import { HeroSectionClient } from "@/components/landing/hero-section-client";
import { HowItWorksSectionClient } from "@/components/landing/how-it-works-section-client";
import IntegrationBar from "@/components/landing/integration-bar";
import PricingSection from "@/components/landing/pricing-section";
import ThreeProtections from "@/components/landing/three-protections";
import { getProPrices } from "@/lib/stripe-prices";

export default async function Home() {
  const prices = await getProPrices();

  return (
    <div style={{ background: "var(--al-surface)" }}>
      <HeroSectionClient />
      <IntegrationBar />
      <HowItWorksSectionClient />
      <ThreeProtections />
      <FeaturesCarousel />
      <PricingSection prices={prices} />
      <FaqSection />
      <CtaSection />
    </div>
  );
}
