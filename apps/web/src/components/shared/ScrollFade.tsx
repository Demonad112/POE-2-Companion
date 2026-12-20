"use client";

import { useEffect, useRef, type HTMLAttributes, type RefObject } from "react";

/**
 * Keeps `data-overflow-start` / `data-overflow-end` current on a sideways-scrolling strip as it scrolls or resizes.
 * The fade itself is CSS (globals.css, `[data-scroll-fade]`): give the strip that attribute too.
 */
export function useScrollFade(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => {
      const start = el.scrollLeft > 1;
      const end = el.scrollLeft + el.clientWidth < el.scrollWidth - 1;
      el.toggleAttribute("data-overflow-start", start);
      el.toggleAttribute("data-overflow-end", end);
    };
    update();
    el.addEventListener("scroll", update, { passive: true });
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => {
      el.removeEventListener("scroll", update);
      ro.disconnect();
    };
  }, [ref]);
}

/**
 * A sideways-scrolling strip that fades out at whichever edge has more to
 * show, so a phone user can tell there are tabs off-screen.
 */
export function ScrollFade({ className = "", children, ...rest }: HTMLAttributes<HTMLDivElement>) {
  const ref = useRef<HTMLDivElement>(null);
  useScrollFade(ref);

  return (
    <div ref={ref} data-scroll-fade="" className={`overflow-x-auto ${className}`} {...rest}>
      {children}
    </div>
  );
}
