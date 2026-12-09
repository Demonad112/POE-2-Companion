"use client";

import type { ReactNode } from "react";
import { usePrefs } from "@/hooks/usePrefs";

/** Hides the big hero once the player has chosen a stage; the picker shows one line instead. */
export function HeroCollapse({ children }: { children: ReactNode }) {
  const { playerStage } = usePrefs();
  return <div hidden={Boolean(playerStage)}>{children}</div>;
}
