import type { Metadata } from "next";
import { pageMeta } from '@/lib/pageMeta'
import { atlasClusters, memoryForks } from "@/data/atlasTree";
import { campaignActs } from "@/data/campaign";
import { benchmarkGates } from "@/data/benchmarks";
import { commonMistakes } from "@/data/commonMistakes";
import { ChecklistSection } from "@/components/checklist/ChecklistSection";
import { ChecklistProgressHeader } from "@/components/checklist/ChecklistProgressHeader";
import { ChecklistPhaseNav } from "@/components/checklist/ChecklistPhaseNav";
import { CommonMistakesPanel } from "@/components/checklist/CommonMistakesPanel";
import { GlossaryPanel } from "@/components/checklist/GlossaryPanel";
import { MechanicsPrimer } from "@/components/checklist/MechanicsPrimer";
import { OneZeroChangesPanel, OneZeroOneChangesPanel, OneZeroZeroCChangesPanel, PatchChangesPanel } from "@/components/checklist/PatchChangesPanel";
import { TrialOfChaosPanel } from "@/components/checklist/TrialOfChaosPanel";
import { EssenceCraftingPanel } from "@/components/checklist/EssenceCraftingPanel";
import { NextStepCard } from "@/components/checklist/NextStepCard";
import { ChecklistTools } from "@/components/checklist/ChecklistTools";
import { ProgressTransfer } from "@/components/checklist/ProgressTransfer";
import { PageHeader } from "@/components/layout/PageHeader";
import { stepsByPhase } from "@/lib/roadmapOrder";
import { stepSummaries } from "@/lib/stepSummary";
import { isShown } from "@/lib/visibleRows";

export const metadata: Metadata = pageMeta('Progression Checklist', 'What to do next after the campaign, from your first map to the league quest chains. Tick steps as you go.')

export default function ChecklistPage() {
  const progressTitles = Object.fromEntries([
    ...stepsByPhase.flatMap(({ steps }) => steps.map(({ id, title }) => [id, title])),
    ...campaignActs.flatMap(({ steps }) => steps.map(({ id, title }) => [id, title])),
    ...atlasClusters.map(({ id, name }) => [id, name]),
    ...memoryForks.map(({ id, title }) => [id, title]),
  ]);

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        tool="checklist"
        eyebrow="Endgame roadmap"
        title="Progression"
        accent="Checklist"
        description="What to do next after the campaign, from your first map to the league quest chains. Tick steps as you go."
      />

      {/* The checklist flow: overall bar, Up next, Atlas points, the steps, planner, reference blocks.
          The only cards the card-links canvas joins on this page. */}
      <div data-links className="flex flex-col gap-5">
        <ChecklistProgressHeader />
        <NextStepCard steps={stepSummaries()} onChecklistPage />

        {/* One block, so the sticky phase bar lets go where the steps end. */}
        <div className="flex flex-col gap-5">
          <ChecklistPhaseNav />

          <div className="flex flex-col gap-2.5">
            {stepsByPhase.map(({ phase, steps }, index) => (
              <ChecklistSection
                key={phase}
                index={index}
                phase={phase}
                steps={steps}
                benchmarkGates={benchmarkGates.filter(isShown)}
                mistakes={commonMistakes.filter((m) => isShown(m) && steps.some((s) => s.relatedMistakeIds?.includes(m.id)))}
              />
            ))}
          </div>
        </div>

        <ChecklistTools />

        <section aria-labelledby="checklist-reference" data-reference="" className="flex flex-col gap-3">
          <h2 id="checklist-reference" className="eyebrow font-semibold">
            Reference
          </h2>
          <MechanicsPrimer />
          <OneZeroOneChangesPanel />
          <OneZeroZeroCChangesPanel />
          <OneZeroChangesPanel />
          <PatchChangesPanel />
          <TrialOfChaosPanel />
          <EssenceCraftingPanel />
          <GlossaryPanel />
          <CommonMistakesPanel />
        </section>
      </div>

      <ProgressTransfer titles={progressTitles} />
    </div>
  );
}
