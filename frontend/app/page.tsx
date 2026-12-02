import { Hero } from "@/components/home/Hero";
import { WorkspacePreview } from "@/components/home/WorkspacePreview";
import { WorkspaceTodayBand } from "@/components/home/WorkspaceTodayBand";
import { SoftwarePeoplePanels } from "@/components/home/SoftwarePeoplePanels";
import { ComingNext } from "@/components/home/ComingNext";
import { PricingStrip } from "@/components/home/PricingStrip";
import { WorkWeSupport } from "@/components/home/WorkWeSupport";
import { HomeClosingCta } from "@/components/home/HomeClosingCta";

export default function HomePage() {
  return (
    <>
      <Hero />
      <WorkspacePreview />
      <WorkspaceTodayBand />
      <SoftwarePeoplePanels />
      <ComingNext />
      <PricingStrip />
      <WorkWeSupport />
      <HomeClosingCta />
    </>
  );
}
