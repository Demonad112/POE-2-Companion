"use client";

import type { AtlasCluster, Mechanic } from "@/lib/types";
import { MECHANICS } from "@/lib/atlasMechanic";
import { MECHANIC_LABELS } from "@/lib/constants";
import { Tag } from "@/components/shared/Tag";
import { ScrollFade } from "@/components/shared/ScrollFade";
import { ClusterNode } from "./ClusterNode";
import { IconPlate } from "@/components/icons";

export function MechanicSubTreeList({
  clusters,
  active,
  onPick,
}: {
  clusters: AtlasCluster[];
  active: Mechanic;
  onPick: (mechanic: Mechanic) => void;
}) {
  const activeNodes = clusters
    .filter((c) => c.group === "mechanic-subtree" && c.mechanic === active)
    .sort((a, b) => a.order - b.order);

  return (
    <div>
      <ScrollFade className="mb-3 flex gap-1.5 border border-line bg-surface-sunken p-1.5">
        {MECHANICS.map((mechanic) => (
          <button
            key={mechanic}
            onClick={() => onPick(mechanic)}
            aria-pressed={active === mechanic}
            className={`hit-area flex shrink-0 items-center gap-1.5 px-1 py-1 transition-all ${
              active === mechanic
                ? "bg-surface-sunken ring-1 ring-line"
                : "opacity-50 hover:opacity-80"
            }`}
          >
            <IconPlate name={mechanic} size={24} />
            <Tag mechanic={mechanic} />
          </button>
        ))}
      </ScrollFade>
      <p className="mb-3 text-xs leading-relaxed text-ink-mute">
        Priority order for {MECHANIC_LABELS[active]}. Don&apos;t run this mechanic&apos;s own tablets while doing its quest; they slow it down.
      </p>
      <ul className="grid grid-cols-[minmax(0,1fr)] gap-2">
        {activeNodes.map((cluster, i) => (
          <ClusterNode key={cluster.id} cluster={cluster} num={i + 1} />
        ))}
      </ul>
    </div>
  );
}
