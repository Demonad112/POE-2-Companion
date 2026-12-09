"use client";

import Link from "next/link";
import { usePrefs } from "@/hooks/usePrefs";
import { STARTER_BUILDS } from "@/data/starterBuilds";

/** The starter build picked on /builds, or a link to pick one. */
export function ChosenBuild() {
  const { chosenBuildId } = usePrefs();
  const b = STARTER_BUILDS.find((x) => x.id === chosenBuildId);
  return (
    <p className="card flex flex-wrap items-center gap-x-3 px-4 py-3 text-sm" data-testid="campaign-build">
      {b ? (
        <>
          <span className="text-ink-dim">Your build:</span>
          <strong className="text-ink">{b.name} ({b.className})</strong>
          <Link href="/builds" className="text-accent underline underline-offset-2">change</Link>
        </>
      ) : (
        <Link href="/builds" className="text-accent underline underline-offset-2">Pick a starter build</Link>
      )}
    </p>
  );
}
