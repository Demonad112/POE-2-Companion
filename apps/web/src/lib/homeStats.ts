import { farmingStrategies } from "@/data/strategies";

/** Strategy names by id, so a module card can name the pinned one. */
export function strategyNames(): Record<string, string> {
  return Object.fromEntries(farmingStrategies.map((s) => [s.id, s.name]));
}
