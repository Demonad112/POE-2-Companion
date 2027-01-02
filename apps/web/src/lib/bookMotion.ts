/** The Reliquary book's two movements: a claimed card going to the hand, and a page turning. Neither runs when `cardsStill()`. */
import { CARD_EASE, cardsStill } from "./cardMotion";

/** Lifts a copy of the lead card off the page. The caller claims the card, then calls the result to land the copy in the hand. */
export function liftCard(lead: HTMLElement, id: string): (() => void) | null {
  const card = lead.querySelector<HTMLElement>(".big-card");
  if (!card || cardsStill()) return null;
  const box = card.getBoundingClientRect();
  const copy = card.cloneNode(true) as HTMLElement;
  copy.classList.add("rlq-fly");
  copy.setAttribute("aria-hidden", "true");
  Object.assign(copy.style, { left: `${box.left}px`, top: `${box.top}px`, width: `${box.width}px` });
  return () => {
    document.body.append(copy);
    void land(copy, box, id).finally(() => copy.remove());
  };
}

async function land(copy: HTMLElement, box: DOMRect, id: string) {
  const place = document.querySelector<HTMLElement>(`.live-fan button[data-card="${id}"]`);
  if (place) place.style.opacity = "0";
  try {
    // The next card is dealt in while this one is in the air.
    document.querySelector(".rlq-lead")?.animate([{ transform: "translateX(56px) rotate(5deg)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 520, delay: 260, easing: CARD_EASE, fill: "backwards" });
    document.querySelector(".rlq-lead-text")?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: 320, fill: "backwards" });
    const up = "translateY(-14px) scale(1.04)";
    await copy.animate([{ transform: "none" }, { transform: up }], { duration: 240, easing: "ease-out", fill: "forwards" }).finished;
    if (!place?.isConnected) return;
    const at = place.getBoundingClientRect();
    const m = new DOMMatrixReadOnly(getComputedStyle(place.closest("li")!).transform);
    const x = at.left + at.width / 2 - box.left - box.width / 2;
    // The hand can be below the screen: then the card leaves over the bottom edge.
    const y = Math.min(at.top + at.height / 2, window.innerHeight + box.height * 0.4) - box.top - box.height / 2;
    const turn = (Math.atan2(m.b, m.a) * 180) / Math.PI;
    const scale = (place.offsetWidth * Math.hypot(m.a, m.b)) / box.width;
    await copy.animate([{ transform: up }, { transform: `translate(${x}px, ${y}px) rotate(${turn}deg) scale(${scale})` }], { duration: 520, easing: "cubic-bezier(.45, 0, .15, 1)", fill: "forwards" }).finished;
  } finally {
    place?.style.removeProperty("opacity");
  }
}

/** A still copy of a page, to turn once React has replaced it. Without the hooks that find a card on the live page. */
export function copyPage(page: HTMLElement): HTMLElement {
  const copy = page.cloneNode(true) as HTMLElement;
  copy.querySelectorAll("[data-binder-card], [data-card], [data-left]").forEach((el) => ["data-binder-card", "data-card", "data-left"].forEach((a) => el.removeAttribute(a)));
  copy.setAttribute("aria-hidden", "true");
  copy.inert = true;
  return copy;
}

/** Forward, the old page lifts away over the new one. Back, the page we return to falls onto the old one. */
export function turnPage(page: HTMLElement, before: HTMLElement, forward: boolean) {
  const book = page.parentElement!;
  book.querySelectorAll(".rlq-leaf").forEach((el) => el.remove());
  if (cardsStill()) return;
  const wide = window.matchMedia("(width >= 981px)").matches;
  const leaf = forward ? before : copyPage(page);
  const under = forward ? null : before;
  if (under) {
    under.classList.add("rlq-leaf");
    book.append(under);
  }
  leaf.classList.add("rlq-leaf");
  book.append(leaf);
  // A book on desktop, bound at the side. On a phone it is bound at the top, under the tabs.
  const turned = { transform: `perspective(2200px) ${wide ? "rotateY(-92deg)" : "rotateX(92deg)"}`, filter: "brightness(.35)" };
  const flat = { transform: `perspective(2200px) ${wide ? "rotateY(0deg)" : "rotateX(0deg)"}`, filter: "brightness(1)" };
  const done = () => {
    leaf.remove();
    under?.remove();
  };
  leaf
    .animate(forward ? [flat, turned] : [turned, flat], { duration: 460, easing: forward ? "cubic-bezier(.5, 0, .9, .6)" : "cubic-bezier(.1, .5, .3, 1)", fill: "both" })
    .finished.then(done, done);
}
