"use client";

import Link from "next/link";
import { usePrefs } from "@/hooks/usePrefs";

/** "Go to Act 1": saves the stage as Campaign, Act 1, then opens the Campaign page. */
export function GoToActButton() {
  const { setPlayerStage, setCurrentAct } = usePrefs();
  return (
    <Link
      href="/campaign"
      className="btn btn-primary inline-flex"
      onClick={() => {
        setPlayerStage("campaign");
        setCurrentAct(1);
      }}
    >
      Go to Act 1
    </Link>
  );
}
