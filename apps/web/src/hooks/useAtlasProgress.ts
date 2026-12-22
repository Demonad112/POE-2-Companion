"use client";

import { useCallback, useMemo } from "react";
import { usePersistedState } from "./usePersistedState";
import { atlasClusters, memoryForks } from "@/data/atlasTree";
import { countIn } from "@/lib/progressCount";
import { isShown } from "@/lib/visibleRows";

const SHOWN_IDS = [...atlasClusters, ...memoryForks].filter(isShown).map((n) => n.id);

export function useAtlasProgress() {
  const { state, setState } = usePersistedState();
  const { allocatedClusterIds, allocatedForkIds } = state.atlas;

  const toggleCluster = useCallback(
    (clusterId: string) => {
      setState((prev) => {
        const set = new Set(prev.atlas.allocatedClusterIds);
        if (set.has(clusterId)) set.delete(clusterId);
        else set.add(clusterId);
        return {
          ...prev,
          atlas: { ...prev.atlas, allocatedClusterIds: Array.from(set) },
        };
      });
    },
    [setState]
  );

  const toggleFork = useCallback(
    (forkId: string) => {
      setState((prev) => {
        const set = new Set(prev.atlas.allocatedForkIds);
        if (set.has(forkId)) set.delete(forkId);
        else set.add(forkId);
        return {
          ...prev,
          atlas: { ...prev.atlas, allocatedForkIds: Array.from(set) },
        };
      });
    },
    [setState]
  );

  const isClusterAllocated = useCallback(
    (clusterId: string) => allocatedClusterIds.includes(clusterId),
    [allocatedClusterIds]
  );

  const isForkAllocated = useCallback(
    (forkId: string) => allocatedForkIds.includes(forkId),
    [allocatedForkIds]
  );

  // Count only ids that are still shown, as the checklist and home tool card do.
  const allocatedCount = useMemo(
    () =>
      countIn(SHOWN_IDS, [...allocatedClusterIds, ...allocatedForkIds]),
    [allocatedClusterIds, allocatedForkIds]
  );
  const allocationTotal = SHOWN_IDS.length;
  const allocationPercent =
    allocationTotal === 0 ? 0 : Math.round((allocatedCount / allocationTotal) * 100);

  return {
    toggleCluster,
    toggleFork,
    isClusterAllocated,
    isForkAllocated,
    allocationPercent,
    allocatedCount,
    allocationTotal,
  };
}
