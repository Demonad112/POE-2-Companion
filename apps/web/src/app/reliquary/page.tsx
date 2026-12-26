import type { Metadata } from "next";
import { pageMeta } from "@/lib/pageMeta";
import { ReliquaryPage } from "@/components/reliquary/ReliquaryPage";

export const metadata: Metadata = pageMeta("Campaign Reliquary", "All 26 permanent campaign rewards from Acts 1 to 6 as stained glass cards: the next one to get, the ones you missed and your totals.");

export default function Page() {
  return <ReliquaryPage />;
}
