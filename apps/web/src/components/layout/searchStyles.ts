/** Shared by the search dialog and its loading shell (CommandPalette), so the swap doesn't move anything. */
export const SEARCH_BACKDROP = "fixed inset-0 z-50 flex items-start justify-center bg-black/60 px-4 pt-[12vh] backdrop-blur-sm";
/** Fills the backdrop behind the frame, so a click outside the dialog lands on a real button. */
export const SEARCH_SCRIM = "absolute inset-0 cursor-default";
export const SEARCH_FRAME = "relative w-full max-w-xl overflow-hidden card shadow-2xl";
export const SEARCH_INPUT =
  "w-full border-b border-[var(--line)] bg-transparent px-4 py-3.5 text-sm text-ink [--focus-offset:-2px] placeholder:text-ink-mute";
export const SEARCH_PLACEHOLDER = "Search steps, strategies, bosses, builds...";
export const SEARCH_FOOTER =
  "flex items-center justify-between border-t border-line px-4 py-2 text-[length:var(--fs-11)] text-ink-mute";
