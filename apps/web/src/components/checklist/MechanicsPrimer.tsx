import { oneZeroChanges, primerFacts } from "@/data/mechanicsPrimer";
import type { PrimerFact } from "@/lib/types";
import { Accordion } from "@/components/shared/Accordion";
import { SourceFlag } from "@/components/shared/SourceFlag";
import { ProOnly, ProSwap } from "@/components/shared/ProToggle";
import { MapIcon, type IconName } from "@/components/icons";

/** Icon per primer fact (IMG-2 set); a fact without one renders without an icon. */
const FACT_ICON: Record<string, IconName> = {
  "primer-tiers": "waystone",
  "primer-mods": "waystone",
  "primer-boss-death": "map-boss",
  "primer-tablet-slots": "tablet",
  "primer-tablet-mods": "tablet",
  "primer-powerful-boss": "map-boss",
  "primer-atlas-points": "atlas-node",
};

const primerIds = ["one-zero-changes", ...primerFacts.map((f) => f.id), ...oneZeroChanges.map((f) => f.id)];

export function MechanicsPrimer() {
  return (
    <Accordion
      id="mechanics-primer"
      lazy
      anchors={primerIds}
      title="Before your first map — how the endgame works"
      summary="Tiers and area level, what Waystone mods cost you, tablet slots, how you climb tiers, and what changed in 1.0."
    >
      <div className="flex flex-col gap-4">
        <FactList facts={primerFacts} />

        <section aria-labelledby="one-zero-changes" className="flex flex-col gap-2">
          <h3 id="one-zero-changes" className="scroll-mt-24 text-sm font-semibold text-ink">
            What changed in 1.0
          </h3>
          <p className="text-sm text-ink-mute">Combat rules that moved since early access. Older guides still quote the old numbers.</p>
          <FactList facts={oneZeroChanges} />
        </section>
      </div>
    </Accordion>
  );
}

function FactList({ facts }: { facts: PrimerFact[] }) {
  return (
    <dl className="grid gap-3 sm:grid-cols-2">
      {facts.map((fact) => (
        <div key={fact.id} id={fact.id} className="scroll-mt-24">
          <dt className="flex flex-wrap items-center gap-1.5 text-sm font-medium text-ink">
            {FACT_ICON[fact.id] ? (
              <span className="text-accent">
                <MapIcon name={FACT_ICON[fact.id]} size={16} />
              </span>
            ) : null}
            {fact.topic}
            <ProOnly>
              <SourceFlag source={fact.source} />
            </ProOnly>
          </dt>
          <dd className="mt-0.5 text-sm text-ink-mute">
            <ProSwap short={fact.short} long={fact.detail} />
          </dd>
        </div>
      ))}
    </dl>
  );
}
