import type { Metadata } from "next";
import Link from "next/link";
import { pageMeta } from "@/lib/pageMeta";
import { CampaignChecklist } from "@/components/campaign/CampaignChecklist";
import { FORGEMARK_GUIDE_ID, leagueQuestsActive, UPGRADING_FORGEMARKS } from "@/data/leagueQuests";
import { Detail } from "@/components/shared/Detail";

export const metadata: Metadata = pageMeta("Campaign", "Every permanent campaign reward in Acts 1 to 6, plus the Act 5 and 6 routes, checked against 1.0 guides.");

function Forgemarks() {
  return (
    <>
      <p className="text-sm text-ink-dim">
        <Detail text={{
          basic: "Mark a mod you want to improve, then use Varric’s Reforging Bench to raise it one tier.",
          pro: "Use an Upgrading Forgemark on an eligible item up to item level 35. Reforging raises the marked mod one tier. Gear type determines which currency to use.",
        }} />
      </p>
      <ul className="mt-2 space-y-1 text-sm text-ink-dim">
        {UPGRADING_FORGEMARKS.map(({ name, gear }) => <li key={name}>{name} · {gear}</li>)}
      </ul>
      <a href="https://pathofexile2.com/community/post/12865/comment/16932" className="mt-2 inline-flex min-h-11 items-center text-sm text-accent underline">Currency rename in 1.0.0c</a>
    </>
  );
}

export default function CampaignPage() {
  return (
    <div className="campaign-page">
      <CampaignChecklist
        forgemarks={leagueQuestsActive() ? { id: FORGEMARK_GUIDE_ID, body: <Forgemarks /> } : undefined}
      />
      <p className="text-sm text-ink-mute">
        <Detail
          text={{
            basic: "After Act 6, your endgame starts:",
            pro: "The campaign ends when you speak to Doryani in The Ziggurat Refuge after The Beast in Act 6. Your endgame starts there:",
          }}
        />{" "}
        <Link href="/checklist" className="text-accent underline">open the endgame checklist</Link>.
      </p>
    </div>
  );
}
