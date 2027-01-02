"use client";

import { useCallback, useMemo } from "react";
import { usePersistedState } from "./usePersistedState";
import { atlasClusters, memoryForks } from "@/data/atlasTree";
import { countIn, setChecked } from "@/lib/progressCount";
import { isShown } from "@/lib/visibleRows";

const SHOWN_IDS = [...atlasClusters, ...memoryForks].filter(isShown).map((n) => n.id);

export function useAtlasProgress() {
  const { state, setState } = usePersistedState();
  const { allocatedClusterIds, allocatedForkIds } = state.atlas;

  const setClusterAllocated = useCallback(
    (clusterId: string, checked: boolean) => setState((prev) => {
      const ids = prev.atlas.allocatedClusterIds;
      const next = setChecked(ids, clusterId, checked);
      return next === ids ? prev : { ...prev, atlas: { ...prev.atlas, allocatedClusterIds: next } };
    }),
    [setState]
  );

  const setForkAllocated = useCallback(
    (forkId: string, checked: boolean) => setState((prev) => {
      const ids = prev.atlas.allocatedForkIds;
      const next = setChecked(ids, forkId, checked);
      return next === ids ? prev : { ...prev, atlas: { ...prev.atlas, allocatedForkIds: next } };
    }),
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
    setClusterAllocated,
    setForkAllocated,
    isClusterAllocated,
    isForkAllocated,
    allocationPercent,
    allocatedCount,
    allocationTotal,
  };
}
