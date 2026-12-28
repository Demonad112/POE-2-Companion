"use client";

import { useId, type ReactNode } from "react";
import { usePrefs } from "@/hooks/usePrefs";

/** The compact "Basic / Pro" switch (off = Basic, the default) for the checklist, Atlas and dashboard headers. Shares the site-wide detail mode with DetailToggle. */
export function ProToggle({ className = "" }: { className?: string }) {
  const { proDetail, setProDetail } = usePrefs();
  const stateId = useId();
  return (
    <>
      <button
        type="button"
        aria-pressed={proDetail}
        aria-describedby={stateId}
        title="Basic shows the short version; Pro adds the detail"
        onClick={() => setProDetail(!proDetail)}
        className={`hit-area inline-flex items-stretch overflow-hidden rounded-md border border-line-strong text-xs ${className}`}
      >
        <span className={`flex items-center px-3 py-1.5 ${proDetail ? "text-ink-dim" : "bg-accent-soft text-accent"}`}>Basic</span>
        <span className="sr-only"> / </span>
        <span className={`flex items-center border-l border-line-strong px-3 py-1.5 ${proDetail ? "bg-accent-soft text-accent" : "text-ink-dim"}`}>Pro</span>
      </button>
      {/* Outside the button, so its name stays "Basic / Pro"; "pressed" alone doesn't say which is on (CL14). */}
      <span id={stateId} className="sr-only">
        {proDetail ? "Pro detail is on" : "Basic detail is on"}
      </span>
    </>
  );
}

/** The short caddy line by default, the full text under Pro detail. Takes strings, so server components can use it. */
export function ProSwap({ short, long }: { short: string; long?: string }) {
  const { proDetail } = usePrefs();
  return <>{proDetail && long ? long : short}</>;
}

/** Renders its children only while Pro detail is on. */
export function ProOnly({ children }: { children: ReactNode }) {
  const { proDetail } = usePrefs();
  return proDetail ? <>{children}</> : null;
}
