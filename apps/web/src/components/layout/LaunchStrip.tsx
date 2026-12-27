"use client";

import Link from "@/components/shared/Link";
import { useEffect, useState } from "react";
import { LAUNCH_AT } from "@/lib/constants";
import { launchPhase, launchText, DAY_MS, LIVE_WINDOW_MS } from "@/lib/launch";

/**
 * Launch-week strip (F1). Unset `NEXT_PUBLIC_LAUNCH_AT` renders nothing. The first render is the UTC
 * sentence (the same on server and client); the viewer's zone replaces it after mount, and the phase is
 * re-evaluated on a timer so the strip flips at the launch instant without a rebuild. The row is a fixed
 * height with one clamped line, so neither swap moves the page.
 */
export function LaunchStrip() {
  const [now, setNow] = useState<number | null>(null);
  const [zone, setZone] = useState<string | undefined>();

  useEffect(() => {
    const at = LAUNCH_AT;
    if (at === null) return;
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      const t = Date.now();
      setZone(Intl.DateTimeFormat().resolvedOptions().timeZone);
      setNow(t);
      // Next change: the launch instant, or the end of the live window. Re-check at least every minute-ish
      // is unnecessary; setTimeout caps at ~24.8 days, so clamp to a day.
      const next = t < at ? at : at + LIVE_WINDOW_MS;
      timer = setTimeout(tick, Math.min(Math.max(next - t, 1000) + 50, DAY_MS));
    };
    tick();
    return () => clearTimeout(timer);
  }, []);

  if (LAUNCH_AT === null) return null;
  const phase = now === null ? "before" : launchPhase(now, LAUNCH_AT);
  if (phase === "hidden") return null;

  return (
    <div
      data-launch-strip={phase}
      className="launch-strip border-b border-accent-line bg-surface/80 text-[length:var(--fs-12)] text-ink"
    >
      <div className="shell flex h-9 items-center justify-center">
        <p className="line-clamp-2 text-center leading-tight">
          {phase === "live" ? (
            <>
              <strong className="font-semibold text-accent">1.0 is live</strong> ·{" "}
              <Link href="/methodology/#latest-changes" className="text-accent underline underline-offset-2 hover:text-ink">
                what changed
              </Link>
            </>
          ) : (
            launchText(LAUNCH_AT, zone)
          )}
        </p>
      </div>
    </div>
  );
}
