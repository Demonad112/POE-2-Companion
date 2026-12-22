"use client";

import Link from "next/link";
import { usePrefs } from "@/hooks/usePrefs";
import { BUILDS } from "@/data/starterBuilds";

/** The starter build picked on /builds, or a link to pick one. */
export function ChosenBuild() {
  const { chosenBuildId } = usePrefs();
  const b = BUILDS.find((x) => x.id === chosenBuildId);
  return (
    <p className="card flex flex-wrap items-center gap-x-3 px-4 py-0 text-sm" data-testid="campaign-build">
      {b ? (
        <>
          <span className="text-ink-dim">Your build:</span>
          <strong className="text-ink">{b.name} ({b.className})</strong>
          <a href={b.href} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-(--tap-min) items-center text-accent underline underline-offset-2">
            {b.kind === "guide" ? "Open guide" : "View PoB snapshot"}
          </a>
          <Link href="/builds" className="inline-flex min-h-(--tap-min) items-center text-accent underline underline-offset-2">Change</Link>
        </>
      ) : (
        <Link href="/builds" className="inline-flex min-h-(--tap-min) items-center text-accent underline underline-offset-2">Pick a starter build</Link>
      )}
    </p>
  );
}
