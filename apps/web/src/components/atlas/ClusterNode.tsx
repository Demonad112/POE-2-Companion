"use client";

import { useState } from "react";
import type { AtlasCluster } from "@/lib/types";
import { ProOnly } from "@/components/shared/ProToggle";
import { SourceFlag } from "@/components/shared/SourceFlag";
import { Detail } from "@/components/shared/Detail";
import { useDetailMode } from "@/lib/detailMode";
import { useAtlasProgress } from "@/hooks/useAtlasProgress";
import { Tag } from "@/components/ui";
import { ShowOnTreeButton, useAtlasMap } from "./AtlasMapContext";

/** Descriptions longer than this are clamped to two lines until expanded. */
const LONG = 120;

/** `num` is the shown position, which matches the map's route number once hidden clusters are skipped. */
export function ClusterNode({ cluster, num }: { cluster: AtlasCluster; num?: number }) {
  const { isClusterAllocated, setClusterAllocated } = useAtlasProgress();
  const allocated = isClusterAllocated(cluster.id);
  const { current } = useAtlasMap();
  const isCurrent = current?.id === cluster.id;
  const [expanded, setExpanded] = useState(false);
  const detail = useDetailMode();
  const long = (detail === "pro" && cluster.descriptionPro ? cluster.descriptionPro : cluster.description).length > LONG;

  return (
    <li
      id={cluster.id}
      data-reveal="node"
      data-surface="data"
      data-taken={allocated || undefined}
      data-current={isCurrent || undefined}
      className={`scroll-mt-40 border px-3 py-2.5 shadow-[var(--lift)] transition-colors max-sm:py-1.5 ${
        allocated ? "border-good/40" : "border-line hover:border-line-strong"
      }`}
    >
      <div className="flex items-start gap-1.5">
        <label className="-my-2.5 max-sm:-my-1.5 -ml-3 flex min-h-(--tap-min) min-w-(--tap-min) shrink-0 cursor-pointer items-center justify-center">
          <input
            type="checkbox"
            checked={allocated}
            onChange={(event) => setClusterAllocated(cluster.id, event.currentTarget.checked)}
            aria-label={`Allocated ${cluster.name}`}
            className="size-4"
          />
        </label>
        <span
          className={`tabular mt-px flex size-5 shrink-0 items-center justify-center border text-[length:var(--fs-micro)] ${
            allocated ? "border-good/40 text-good" : "border-accent-line text-accent"
          }`}
        >
          {num ?? cluster.order}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className={`text-sm font-medium ${allocated ? "text-ink-mute line-through" : "text-ink"}`}>
              {cluster.name}
            </span>
            {cluster.killGated ? <Tag>kill-gated</Tag> : null}
            <ProOnly><SourceFlag source={cluster.source} /></ProOnly>
          </div>
          <p className={`mt-1 text-xs leading-relaxed text-ink-dim ${expanded ? "" : `max-sm:hidden ${long ? "line-clamp-2" : ""}`}`}>
            <Detail text={{ basic: cluster.description, ...(cluster.descriptionPro ? { pro: cluster.descriptionPro } : {}) }} />
          </p>
          {/* Phones: every row's description is one tap away (compact rows); from sm up only the long ones clamp. */}
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            aria-expanded={expanded}
            aria-label={`${expanded ? "Less" : "More"} about ${cluster.name}`}
            className={`hit-area mt-0.5 !min-h-0 -mb-1 text-[length:var(--fs-12)] text-accent hover:underline ${long ? "" : "sm:hidden"}`}
          >
            {expanded ? "Less" : "More"}
          </button>
        </div>
        <ShowOnTreeButton names={cluster.treeNodes} label={cluster.name} />
      </div>
    </li>
  );
}
