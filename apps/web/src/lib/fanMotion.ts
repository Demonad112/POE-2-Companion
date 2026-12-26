import { dealHidden, dealPoses, dealRange, dealRest, dealStep, handPoses, handStepAt, type FanBox } from "./cardFan";
import { cardsStill } from "./cardMotion";

export type FanKind = "hand" | "deal";
export interface FanEvents {
  /** A card was raised, or none is (-1). */
  onRaise: (index: number) => void;
  onOpen: (index: number, button: HTMLElement) => void;
  /** Deal: how many cards are out of sight on each side. */
  onHidden: (hidden: { older: number; newer: number }) => void;
}

const clamp = (n: number, min: number, max: number): number => Math.min(max, Math.max(min, n));
const easeOut = (p: number): number => 1 - (1 - p) ** 4;
const easeInOut = (p: number): number => (p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2);

interface Press {
  x: number;
  start: number;
  middle: number;
  last: number;
  time: number;
  /** Cards a second, smoothed. */
  speed: number;
}

/**
 * Moves a fan of cards. "hand": the finger runs along the arc and the card under it rises. "deal": sliding deals the
 * cards through a window of six. In both, a tap raises a card and a tap on a raised card opens it. It writes the cards'
 * transforms itself, so a drag doesn't render React. The shapes are in `cardFan.ts`.
 */
export class FanMotion {
  private items: HTMLElement[] = [];
  private raisedCard = -1;
  /** Where the raise is heading, and where it is. */
  private aim = 0;
  private at = 0;
  private raisedTo = 0;
  private raised = 0;
  private middleTo = 0;
  private middle = 0;
  private speed = 0;
  private spread = 1;
  private introFrom: number | null = null;
  private touched = false;
  private press: Press | null = null;
  private dragging = false;
  private dragged = false;
  private wasRaised = -1;
  private mouse = false;
  private frame = 0;
  private time = 0;
  private readonly cleanup: (() => void)[] = [];

  constructor(
    private readonly el: HTMLElement,
    private readonly kind: FanKind,
    private readonly events: FanEvents,
  ) {
    this.sync();
    this.listen();
    const resize = new ResizeObserver(() => this.draw());
    resize.observe(el);
    this.cleanup.push(() => resize.disconnect());
    this.playWhenSeen();
  }

  private get count() {
    return this.items.length;
  }

  /** Reads the cards again after React changed them. A new card is raised in the hand; the top fan goes to it. */
  sync() {
    const before = this.count;
    this.items = [...this.el.children].filter((c): c is HTMLElement => c instanceof HTMLElement);
    if (before === this.count) return this.draw();
    if (!this.count) return;
    const { from, to } = dealRange(this.count);
    this.middleTo = to;
    this.middle = before ? clamp(this.middle, from, to) : to;
    if (this.kind === "hand") this.raise(this.count - 1, before === 0);
    else {
      this.lower();
      this.tellHidden();
    }
    this.draw();
    this.wake();
  }

  /** Deals five older (-1) or newer (1) cards into view. */
  page(direction: -1 | 1) {
    this.stopIntro();
    this.lower();
    this.middleTo = dealRest(this.middleTo + direction * 5, this.count);
    this.tellHidden();
    this.wake();
  }

  destroy() {
    cancelAnimationFrame(this.frame);
    this.cleanup.forEach((off) => off());
  }

  private tellHidden() {
    if (this.kind === "deal") this.events.onHidden(dealHidden(this.middleTo, this.count));
  }

  private raise(index: number, now = false) {
    const i = clamp(index, 0, this.count - 1);
    if (this.raised < 0.05) this.at = i;
    this.aim = i;
    this.raisedTo = 1;
    if (this.kind === "deal") {
      const half = dealRange(this.count).from;
      if (Math.abs(i - this.middleTo) > half) this.middleTo = dealRest(i, this.count);
      this.tellHidden();
    }
    if (now) {
      this.at = i;
      this.raised = 1;
    }
    this.tellRaised(i);
    this.wake();
  }
  private lower() {
    this.raisedTo = 0;
    this.tellRaised(-1);
  }
  private tellRaised(i: number) {
    if (i === this.raisedCard) return;
    this.raisedCard = i;
    this.events.onRaise(i);
  }

  private wake() {
    if (this.frame) return;
    this.time = 0;
    this.frame = requestAnimationFrame((t) => this.tick(t));
  }
  private tick(now: number) {
    this.frame = 0;
    const seconds = this.time ? Math.min(0.033, (now - this.time) / 1000) : 0.016;
    this.time = now;
    const still = cardsStill();
    const toward = (rate: number) => (still ? 1 : 1 - Math.exp(-seconds * rate));
    const before = this.middle;
    if (this.introFrom !== null) this.playIntro(now);
    else {
      this.at += (this.aim - this.at) * toward(this.dragging ? 26 : 15);
      this.raised += (this.raisedTo - this.raised) * toward(14);
      if (!(this.dragging && this.kind === "deal")) this.middle += (this.middleTo - this.middle) * toward(8);
    }
    this.speed = still ? 0 : this.speed + (Math.abs(this.middle - before) / seconds - this.speed) * toward(16);
    const settled =
      this.introFrom === null && !this.dragging && this.speed < 0.02 &&
      [this.aim - this.at, this.raisedTo - this.raised, this.middleTo - this.middle].every((d) => Math.abs(d) < 0.002);
    if (settled) {
      this.at = this.aim;
      this.raised = this.raisedTo;
      this.middle = this.middleTo;
      this.speed = 0;
    } else this.frame = requestAnimationFrame((t) => this.tick(t));
    this.draw();
  }

  private box(): FanBox {
    return { width: this.el.clientWidth, card: this.items[0]!.offsetWidth };
  }
  private draw() {
    if (!this.count) return;
    const poses = this.kind === "hand" ? handPoses : dealPoses;
    const { at, raised, spread, middle, speed } = this;
    poses(this.count, this.box(), { at, raised, spread, middle, speed }).forEach((p, i) => {
      const { style } = this.items[i]!;
      style.transform = `translate(${p.x.toFixed(2)}px, ${p.y.toFixed(2)}px) rotate(${p.turn.toFixed(2)}deg) scale(${p.scale.toFixed(3)})`;
      if (this.kind === "hand") return;
      style.opacity = p.opacity.toFixed(3);
      style.visibility = p.opacity < 0.02 ? "hidden" : "visible";
    });
  }

  /** Once, when the fan is first seen: the hand opens and a card runs along it; the top fan deals from the first card. */
  private playWhenSeen() {
    if (cardsStill()) return;
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        seen.disconnect();
        if (this.touched || this.count < 3 || cardsStill()) return;
        this.introFrom = 0;
        this.wake();
      },
      { threshold: 0.6 },
    );
    seen.observe(this.el);
    this.cleanup.push(() => seen.disconnect());
  }
  private playIntro(now: number) {
    this.introFrom ||= now;
    const ms = now - this.introFrom;
    const part = (from: number, length: number) => clamp((ms - from) / length, 0, 1);
    if (this.kind === "hand") {
      this.spread = easeOut(part(0, 750));
      this.raised = part(450, 260);
      this.at = easeInOut(part(520, 1250)) * (this.count - 1);
      if (ms > 1800) this.stopIntro();
    } else {
      const { from, to } = dealRange(this.count);
      this.middle = from + easeInOut(part(0, 1700)) * (to - from);
      if (ms > 1700) this.stopIntro();
    }
  }
  private stopIntro() {
    this.touched = true;
    if (this.introFrom === null) return;
    this.introFrom = null;
    this.spread = 1;
  }

  private slide(px: number) {
    const step = handStepAt(px, this.count, this.box());
    const i = Math.round(step);
    const off = step - i;
    // Each card holds the finger a little before it lets go to the next.
    this.aim = i + off * Math.abs(off) * 1.6;
    this.raisedTo = 1;
    this.tellRaised(i);
    this.wake();
  }

  private listen() {
    const on = <K extends keyof HTMLElementEventMap>(type: K, run: (e: HTMLElementEventMap[K]) => void) => {
      this.el.addEventListener(type, run);
      this.cleanup.push(() => this.el.removeEventListener(type, run));
    };
    const across = (e: PointerEvent) => e.clientX - this.el.getBoundingClientRect().left;
    const indexOf = (e: Event) => this.items.findIndex((item) => e.target instanceof Node && item.contains(e.target));

    on("pointerdown", (e) => {
      if (!this.count) return;
      this.stopIntro();
      const x = across(e);
      this.press = { x: e.clientX, start: x, middle: this.middle, last: x, time: e.timeStamp, speed: 0 };
      this.wasRaised = this.raisedTo ? this.raisedCard : -1;
      this.mouse = e.pointerType === "mouse";
      this.dragged = false;
    });
    on("pointermove", (e) => {
      if (!this.count) return;
      const { press } = this;
      if (!press) {
        if (e.pointerType === "mouse" && this.kind === "hand") {
          this.stopIntro();
          this.slide(across(e));
        }
        return;
      }
      if (!this.dragging) {
        if (Math.abs(e.clientX - press.x) < 7) return;
        this.dragging = this.dragged = true;
        this.el.setPointerCapture(e.pointerId);
        if (this.kind === "deal") this.lower();
      }
      const x = across(e);
      if (this.kind === "hand") return this.slide(x);
      const step = dealStep(this.box());
      const { from, to } = dealRange(this.count);
      press.speed = 0.6 * press.speed + 0.4 * (((press.last - x) / step / Math.max(1, e.timeStamp - press.time)) * 1000);
      press.last = x;
      press.time = e.timeStamp;
      const want = press.middle + ((press.start - x) / step) * 1.25;
      const kept = clamp(want, from, to);
      this.middle = kept + (want - kept) * 0.25;
      this.wake();
    });
    const release = () => {
      const { press } = this;
      this.press = null;
      if (!press || !this.dragging) return;
      this.dragging = false;
      if (this.kind === "hand") this.aim = this.raisedCard;
      else {
        this.middleTo = dealRest(this.middle + press.speed * 0.22, this.count);
        this.tellHidden();
      }
      this.wake();
    };
    on("pointerup", release);
    on("pointercancel", release);

    on("click", (e) => {
      const under = indexOf(e);
      // The mouse has already raised the card it means, and the space a raised card left behind still belongs to it.
      const i = this.kind === "hand" && (e.target === this.el || (this.mouse && e.detail > 0)) ? this.raisedCard : under;
      const drag = this.dragged;
      this.dragged = false;
      // detail 0 is Enter or Space, which has no first tap to raise the card.
      const key = e.detail === 0;
      if (i < 0 || (drag && !key)) return;
      const button = this.items[i]!.querySelector("button");
      if (button && (key || this.wasRaised === i || (this.mouse && this.kind === "hand"))) this.events.onOpen(i, button);
      else this.raise(i);
    });
    on("keydown", (e) => {
      const by = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (!by || !this.count) return;
      e.preventDefault();
      this.stopIntro();
      const i = clamp((this.raisedCard < 0 ? this.count - 1 : this.raisedCard) + by, 0, this.count - 1);
      this.raise(i);
      // A card out of the window is hidden until the fan has moved, and a hidden card can't take focus.
      this.items[i]!.style.visibility = "visible";
      this.items[i]!.querySelector("button")?.focus({ preventScroll: true });
    });
    on("focusin", (e) => {
      if (!(e.target instanceof HTMLElement) || !e.target.matches(":focus-visible")) return;
      const i = indexOf(e);
      if (i < 0 || i === this.raisedCard) return;
      this.stopIntro();
      this.raise(i);
    });
  }
}
