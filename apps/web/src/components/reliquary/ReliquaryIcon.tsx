import type { CardIcon } from "@/data/reliquary";

/** Stroke paths on a 24 px grid; the colour comes from `.rel-icon[data-icon]`. */
const PATHS: Record<CardIcon, string> = {
  points: "M12 3l2.1 6.4L20.5 12l-6.4 2.1L12 20.5l-2.1-6.4L3.5 12l6.4-2.1z",
  spirit: "M12 3a9 9 0 1 0 9 9M12 7.5a4.5 4.5 0 1 0 4.5 4.5M12 12h.01",
  life: "M12 20.5C6 16 3.5 12.8 3.5 9.2A4.6 4.6 0 0 1 12 6.8a4.6 4.6 0 0 1 8.5 2.4c0 3.6-2.5 6.8-8.5 11.3z",
  mana: "M12 3.5c-3.5 4.4-6 7.3-6 10.5a6 6 0 0 0 12 0c0-3.2-2.5-6.1-6-10.5z",
  charm: "M8 3.5c0 2.5 1.8 4 4 4s4-1.5 4-4M12 7.5v2M12 9.5l5 5.5-5 5.5L7 15z",
  fire: "M12 2.5c2.2 3.3 5 5.4 5 9.2a5 5 0 1 1-10 0c0-2.1 1.1-3.9 2.3-5.3.1 1.6 1 2.4 1.8 2.8-.2-2.4.4-4.7.9-6.7z",
  cold: "M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9M9.5 4.5 12 7l2.5-2.5M9.5 19.5 12 17l2.5 2.5",
  lightning: "M13.5 2.5 5.5 13.5H12l-1.5 8 8-11H12z",
  resistance: "M12 3l7 3v5c0 4.8-3 8.6-7 10-4-1.4-7-5.2-7-10V6z",
  choice: "M12 21v-7M12 14 5.5 7.5M12 14l6.5-6.5M5 12V7h5M14 7h5v5",
};

/** The stat's icon. Decorative: the text beside it says the same thing. */
export function ReliquaryIcon({ icon, size = 16 }: { icon: CardIcon; size?: number }) {
  return (
    <svg className="rel-icon" data-icon={icon} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={PATHS[icon]} />
    </svg>
  );
}
