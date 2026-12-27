import { commonMistakes } from "@/data/commonMistakes";
import { isShown } from "@/lib/visibleRows";
import { WarningPanel } from "@/components/shared/WarningPanel";
import { Accordion } from "@/components/shared/Accordion";

/**
 * Every progression mistake in one place, collapsed by default: each step now
 * shows its own relevant warnings, so the full list is reference, not a wall
 * of red on first load.
 */
const roadmapMistakeIds = commonMistakes.filter((m) => isShown(m) && m.appliesToStage.includes("roadmap")).map((m) => m.id);

export function CommonMistakesPanel() {
  const count = roadmapMistakeIds.length;
  // Every mistake is hidden until it has a 1.0 source; an empty panel would show a count of 0.
  if (count === 0) return null;
  return (
    <Accordion
      id="common-mistakes"
      lazy
      anchors={roadmapMistakeIds}
      title="All common progression mistakes"
      summary="Each step shows its own warnings — open this for the full list."
      badge={
        <span className="border border-danger/40 bg-danger/15 px-1.5 py-0.5 text-[length:var(--fs-11)] font-medium text-[var(--danger)]">
          {count}
        </span>
      }
    >
      <WarningPanel mistakes={commonMistakes} stage="roadmap" title="Common progression mistakes" collapsible={false} />
    </Accordion>
  );
}
