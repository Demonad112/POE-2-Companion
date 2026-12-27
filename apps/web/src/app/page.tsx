import { preload } from "react-dom";
import Link from "@/components/shared/Link";
import { BASE_PATH } from "@/lib/basePath";
import { CURRENT_PATCH, LIVE_PATCH } from "@/lib/constants";
import { farmCardDesc, patchStory } from "@/lib/patch";
import { TIER_LIST_PATCH } from "@/data/strategies";
import { withoutFarmPlanner } from "@/lib/farmAvailability";
import { CompactAlerts } from "@/components/compact/CompactAlerts";
import { HomeProgress } from "@/components/home/HomeProgress";
import { LastCharacterCard } from "@/components/home/LastCharacterCard";
import { ReliquaryPeek } from "@/components/home/ReliquaryPeek";
import { ToolStatus, type ToolStatusProps } from "@/components/home/ToolStatus";
import { HomeHero, ModuleCard, ThreadRail, type ModuleCardProps } from "@/components/v2";
import { strategyNames } from "@/lib/homeStats";
import { campaignStepRefs, progressTotals, stepSummaries } from "@/lib/stepSummary";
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
  // The hero's star map is a CSS background, found only after the styles: it is Home's largest paint.
  preload(`${BASE_PATH}/images/starmap.svg`, { as: "image", fetchPriority: "high" });
  const story = patchStory(LIVE_PATCH, CURRENT_PATCH, TIER_LIST_PATCH);
  const checklist = stepSummaries().map(({ id, title }) => ({ id, title }));
  return (
    // Gilded Atlas v2 Home: the hero over the star map, one progress line, the Reliquary peek, the modules on the
    // gold thread, then the last character. Compact mode keeps the progress line and the alerts.
    <div className="home-v2 v2">
      <HomeHero
        data-draw-in
        data-compact-hide
        lede={story.lede}
        primary={
          <Link href="/character" className="btn btn-primary">
            Analyse my character
          </Link>
        }
        secondary={
          <Link href="/checklist" className="btn btn-quiet">
            Start the checklist
          </Link>
        }
        line1={<span className="text-gradient-gold">Path of Exile 2</span>}
      />

      <div data-compact-keep>
        <HomeProgress campaign={campaignStepRefs()} checklist={checklist} />
      </div>

      <div data-compact-hide>
        <ReliquaryPeek />
      </div>

      <div className="home-modules" data-compact-hide>
        <ThreadRail>
          {modules().map(({ status, ...m }) => (
            <ModuleCard key={m.href} {...m} vt={status.tool} count={<ToolStatus {...status} />} data-pulse />
          ))}
        </ThreadRail>
      </div>

      <div className="home-last" data-compact-hide>
        <LastCharacterCard />
      </div>
      <CompactAlerts />
      {/* schema.org WebApplication for search engines: a data block, not a script that runs. */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(webApplicationJsonLd(SITE_DESCRIPTION)) }} />
    </div>
  );
}
