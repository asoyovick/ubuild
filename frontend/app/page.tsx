import { Hero } from "@/components/home/Hero";
import { WhoWeAre } from "@/components/home/WhoWeAre";
import { ServicesPreview } from "@/components/home/ServicesPreview";
import { WhoWeServe } from "@/components/home/WhoWeServe";
import { HowItWorksPreview } from "@/components/home/HowItWorksPreview";
import { ClosingBand } from "@/components/home/ClosingBand";

export default function HomePage() {
  return (
    <>
      <Hero />
      <WhoWeAre />
      <ServicesPreview />
      <WhoWeServe />
      <HowItWorksPreview />
      <ClosingBand />
    </>
  );
}
