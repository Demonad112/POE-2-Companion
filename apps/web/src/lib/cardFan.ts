/** The shape of a live fan of cards (components/reliquary/LiveFan): where every card sits for a given moment. Pure. */

export interface FanBox {
  /** Width of the fan and of one card, in px. */
  width: number;
  card: number;
}
export interface FanMoment {
  /** The raised card, in card steps. It moves smoothly from one card to the next, so it can be between two. */
  at: number;
  /** How far that card is raised, 0 to 1. */
  raised: number;
  /** Hand: 0 is a closed deck, 1 the open fan. */
  spread: number;
  /** Deal: the card step in the middle of the visible window, and how fast it moves (steps a second). */
  middle: number;
  speed: number;
}
export interface FanPose {
  x: number;
  y: number;
  /** Degrees. */
  turn: number;
  scale: number;
  opacity: number;
}

/** A card's height for its width: `.rel-card` is 10 / 14.8. */
export const CARD_HEIGHT = 1.48;
/** Cards the "deal" fan shows at once. */
export const DEAL_WINDOW = 6;
/** Room left between a raised card and the edge of the fan. */
const EDGE = 12;

const clamp = (n: number, min: number, max: number): number => Math.min(max, Math.max(min, n));
const sin = (deg: number): number => Math.sin((deg * Math.PI) / 180);
const cos = (deg: number): number => Math.cos((deg * Math.PI) / 180);

/** From the first card's place to the last one's. */
const handWidth = (count: number, { width, card }: FanBox): number => Math.min(width - card - 8, Math.max(0, count - 1) * card * 0.62);
/** How many card steps the neighbours of a raised card open up on each side: a tight hand parts wide, a loose one hardly. */
export function handParting(count: number, box: FanBox): number {
  const step = handWidth(count, box) / Math.max(1, count - 1);
  return step > 0 ? Math.min(3, (0.4 * box.card) / step) : 0;
}

/** Every card in one arc. The raised one slides out along its own tilt and its neighbours part around it. */
export function handPoses(count: number, box: FanBox, { at, raised, spread }: FanMoment): FanPose[] {
  const { width, card } = box;
  const lift = card * CARD_HEIGHT * 0.52;
  const open = handParting(count, box) * raised;
  const slot = (i: number) => i + open * Math.tanh((i - at) / 0.7);
  const first = slot(0);
  const span = slot(count - 1) - first || 1;
  const tilt = Math.min(15, 1.9 * (count - 1));
  return Array.from({ length: count }, (_, i) => {
    const across = count > 1 ? (((slot(i) - first) / span) * 2 - 1) * spread : 0;
    const turn = across * tilt;
    const up = raised * Math.exp(-((i - at) ** 2) / 0.5);
    const free = width / 2 + (across * handWidth(count, box)) / 2 - card / 2 + sin(turn) * lift * up * 0.6;
    return {
      x: free + (clamp(free, EDGE, width - card - EDGE) - free) * up,
      y: lift + 14 + across * across * card * 0.2 - cos(turn) * lift * up,
      turn: turn * (1 - 0.4 * up),
      scale: 1 + 0.1 * up,
      opacity: 1,
    };
  });
}

/** The card step under a finger at `px`: the inverse of `handPoses`, so the raised card stays under the finger. */
export function handStepAt(px: number, count: number, box: FanBox): number {
  const used = handWidth(count, box);
  const part = handParting(count, box);
  const share = clamp((px - (box.width - used) / 2) / (used || 1), 0, 1);
  return clamp(share * (count - 1 + 2 * part) - part, 0, count - 1);
}

/** The first and last place the middle of the window can rest. */
export function dealRange(count: number): { from: number; to: number } {
  const half = (Math.min(DEAL_WINDOW, count) - 1) / 2;
  return { from: half, to: Math.max(half, count - 1 - half) };
}

/** The resting place nearest to `middle`: with six cards on show it lies between two cards. */
export function dealRest(middle: number, count: number): number {
  const { from, to } = dealRange(count);
  return clamp(Math.round(middle - (from % 1)) + (from % 1), from, to);
}

/** Cards out of sight on each side of the window. */
export function dealHidden(middle: number, count: number): { older: number; newer: number } {
  const older = Math.max(0, Math.round(middle - dealRange(count).from));
  return { older, newer: Math.max(0, count - older - Math.min(DEAL_WINDOW, count)) };
}

/** Pixels from one card to the next in the "deal" fan. */
export const dealStep = ({ width, card }: FanBox): number => Math.min((width - card - 22) / (DEAL_WINDOW - 1), card * 0.62);

/** Six cards in view, the older ones tucked behind the left edge. While the fan moves, cards lift as they pass the middle. */
export function dealPoses(count: number, box: FanBox, { at, raised, middle, speed }: FanMoment): FanPose[] {
  const half = dealRange(count).from;
  const step = dealStep(box);
  return Array.from({ length: count }, (_, i) => {
    const off = i - middle;
    const past = Math.max(0, Math.abs(off) - half);
    const place = off < -half ? -half - Math.min(past, 3) * 0.09 : off > half ? half + past * 0.7 : off;
    const opacity = off < -half ? 1 - clamp(past - 1.1, 0, 1) : off > half ? 1 - clamp(past / 0.75, 0, 1) : 1;
    const up = raised * Math.exp(-((i - at) ** 2) / 0.4);
    const riffle = Math.min(speed * 3.2, 20) * Math.exp((-off * off) / 1.6);
    return {
      x: box.width / 2 + place * step + raised * 15 * Math.tanh((i - at) / 0.6) - box.card / 2,
      y: 32 + place * place * 0.0156 * box.card - 26 * up - riffle,
      turn: place * 3.4 * (1 - 0.5 * up),
      scale: 1 + 0.12 * up,
      opacity,
    };
  });
}
