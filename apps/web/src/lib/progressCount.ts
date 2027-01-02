/**
 * How many of `ids` appear in `saved`. Counting from the live id list means a
 * renamed or removed step or node can't keep inflating progress from an old save.
 */
export function countIn(ids: readonly string[], saved: readonly string[]): number {
  const savedSet = new Set(saved);
  let n = 0;
  for (const id of ids) if (savedSet.has(id)) n++;
  return n;
}

/** Apply the requested checked state even when another tab already reached it. */
export function setChecked(ids: string[], id: string, checked: boolean): string[] {
  if (ids.includes(id) === checked) return ids;
  return checked ? [...ids, id] : ids.filter((entry) => entry !== id);
}
