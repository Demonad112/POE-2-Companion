import type { SourceRef } from "@/lib/types";

type Checked = { source?: Pick<SourceRef, "verified">; verified?: SourceRef["verified"] };

/**
 * Unfinished content is hidden, not labelled: only `confirmed` guide rows show. The data keeps every row and id, so
 * saved ticks survive and a row comes back once it has a source. Atlas traps and search strings skip this on purpose.
 */
export function isShown(row: Checked): boolean {
  return (row.source?.verified ?? row.verified) === "confirmed";
}
