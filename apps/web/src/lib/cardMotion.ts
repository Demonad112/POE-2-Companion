import { fxStore } from "./fxTier";

/**
 * Whether the campaign cards should jump instead of move. They answer a tap or a drag, so they still move on a phone,
 * where the automatic effects tier is "still" to save the sky's battery; only a reader's own choice stops them.
 */
export const cardsStill = (): boolean => window.matchMedia("(prefers-reduced-motion: reduce)").matches || fxStore.get().choice === "still";

export const CARD_EASE = "cubic-bezier(.16, 1, .3, 1)";
