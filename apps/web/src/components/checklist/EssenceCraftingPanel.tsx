import { essenceRules, essences } from "@/data/endgameUpdate";
import { Accordion } from "@/components/shared/Accordion";
import { SourceFlag } from "@/components/shared/SourceFlag";
import { isShown } from "@/lib/visibleRows";

const shown = essences.filter(isShown);
const rules = essenceRules.filter(isShown);
const essenceIds = shown.map((e) => e.id);

export function EssenceCraftingPanel() {
  return (
    <Accordion
      id="essence-crafting"
      lazy
      anchors={essenceIds}
      title="Essence crafting — Perfect and Corrupted Essences"
      summary="Affix limits, the Crystallisation Omens, and the high-impact endgame essences."
      badge={
        <span className="border border-line px-1.5 py-0.5 text-[length:var(--fs-11)] text-ink-mute">
          {shown.length} essences
        </span>
      }
    >
      <div className="flex flex-col gap-4">
        <ul className="list-disc space-y-1 pl-5 text-sm text-ink-dim">
          {rules.map((r) => (
            <li key={r.text}>{r.text}</li>
          ))}
        </ul>
        <div className="overflow-x-auto border border-line">
          <table role="table" className="w-full text-sm sm:min-w-[620px]">
            <thead className="max-sm:sr-only border-b border-[var(--line)] bg-[var(--surface-sunken)] text-left text-ink-mute">
              <tr>
                <th className="px-3 py-2 font-medium">Essence</th>
                <th className="px-3 py-2 font-medium">Slot</th>
                <th className="px-3 py-2 font-medium">Mod</th>
                <th className="px-3 py-2 font-medium">Effect and use</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((e) => (
                <tr key={e.id} id={e.id} role="row" className="scroll-mt-28 border-b border-line last:border-0 max-sm:block max-sm:py-1">
                  <td role="cell" className="px-3 py-2 font-medium text-ink max-sm:block max-sm:py-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {e.name}
                      <SourceFlag source={e.source} />
                    </div>
                  </td>
                  <td role="cell" className="px-3 py-2 text-ink-mute max-sm:inline-block max-sm:py-0 max-sm:pr-0">{e.slot}</td>
                  <td role="cell" className="px-3 py-2 text-ink-mute max-sm:inline-block max-sm:py-0">{e.modType}</td>
                  <td role="cell" className="px-3 py-2 text-ink-dim max-sm:block max-sm:py-1">{e.effect}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-ink-mute">
          Values: PoE2DB and Path of Building’s data, read Dec 23, 2026. Affix limits: ConquestCapped (Dec 13) and
          AllThings.How (Dec 23).
        </p>
      </div>
    </Accordion>
  );
}
