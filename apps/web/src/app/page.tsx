import { preload } from "react-dom";
import Link from "@/components/shared/Link";
import { BASE_PATH } from "@/lib/basePath";
import { CURRENT_PATCH, LIVE_PATCH } from "@/lib/constants";
import { farmCardDesc, patchStory } from "@/lib/patch";
import { TIER_LIST_PATCH } from "@/data/strategies";
import { withoutFarmPlanner } from "@/lib/farmAvailability";
import { CompactAlerts } from "@/components/compact/CompactAlerts";
import { LastCharacterCard } from "@/components/home/LastCharacterCard";
import { NextStepPanel } from "@/components/home/NextStepPanel";
import { ReliquaryRow } from "@/components/home/ReliquaryRow";
import { ToolStatus, type ToolStatusProps } from "@/components/home/ToolStatus";
import { HomeHero, ModuleCard, ModuleGrid, type ModuleCardProps } from "@/components/v2";
import { strategyNames } from "@/lib/homeStats";
import { campaignHomeSteps, campaignStepRefs, checklistHomeSteps, progressTotals } from "@/lib/stepSummary";
import { SITE_DESCRIPTION, jsonLdScript, webApplicationJsonLd } from "@/lib/structuredData";

type Module = Pick<ModuleCardProps, "icon" | "title" | "desc" | "href" | "action"> & { status: ToolStatusProps };

/** The tools in the mockup's order (Farm drops out while its planner is on hold). Descriptions stay under ~60 characters and only name what each tool does. */
function modules(): Module[] {
  const { stepIds, atlasIds } = progressTotals();
  return withoutFarmPlanner<Module>([
    {
      icon: "map",
      title: "Campaign",
      desc: "Every permanent reward, act by act.",
      href: "/campaign",
      action: "Open campaign",
      status: { tool: "campaign", stepIds: campaignStepRefs().map((s) => s.id) },
    },
    {
      icon: "holding-up",
      title: "Checklist",
      desc: "What to do next, from campaign end to a juiced farm.",
      href: "/checklist",
      action: "Open checklist",
      status: { tool: "checklist", stepIds },
    },
    {
      icon: "defence",
      title: "Character Analysis",
      desc: "Your character's top fixes, from its Path of Building code.",
      href: "/character",
      action: "Check character",
      status: { tool: "character" },
    },
    {
      icon: "atlas",
      title: "Atlas Tree Planner",
      desc: "Which Atlas nodes to take next, and which to skip.",
      href: "/atlas",
      action: "Plan Atlas",
      status: { tool: "atlas", atlasIds },
    },
    {
      icon: "coins",
      title: "Farming Dashboard",
      desc: farmCardDesc(TIER_LIST_PATCH, LIVE_PATCH),
      href: "/dashboard",
      action: "Open farming",
      status: { tool: "dashboard", strategyNames: strategyNames() },
    },
  ]);
}

export default function Home() {
  // The hero's star map is a CSS background, found only after the styles.
  preload(`${BASE_PATH}/images/starmap.svg`, { as: "image", fetchPriority: "high" });
  const story = patchStory(LIVE_PATCH, CURRENT_PATCH, TIER_LIST_PATCH);
  return (
    // Home: a short hero over the star map, the next step, the Reliquary row, the last character, the tools, then which
    // patch the guide is for. Compact mode keeps the next step and the alerts.
    <div className="home-v2 v2">
      <HomeHero data-draw-in data-compact-hide line1={<span className="text-gradient-gold">Path of Exile 2</span>} />

      <div data-compact-keep>
        <NextStepPanel campaign={campaignHomeSteps()} checklist={checklistHomeSteps()} />
      </div>

      <div data-compact-hide>
        <ReliquaryRow />
      </div>

      <div className="home-last" data-compact-hide>
        <LastCharacterCard />
      </div>

      <div className="home-modules" data-compact-hide>
        <ModuleGrid>
          {modules().map(({ status, ...m }) => (
            <ModuleCard key={m.href} {...m} figure={status.tool} vt={status.tool} count={<ToolStatus {...status} />} data-pulse />
          ))}
        </ModuleGrid>
      </div>

      <p className="home-patch" data-compact-hide>
        {story.lede}
      </p>
      <CompactAlerts />
      {/* schema.org WebApplication for search engines: a data block, not a script that runs. */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(webApplicationJsonLd(SITE_DESCRIPTION)) }} />
    </div>
  );
}
