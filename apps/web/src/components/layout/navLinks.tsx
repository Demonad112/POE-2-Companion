import type { ReactNode } from "react";
import { withoutHiddenFarm } from "@/lib/farmAvailability";

/* The four tools, shared by the header (NavBar, above 980px) and the phone tab
   bar (MobileTabBar, 980px and below). */

function ChecklistIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" className="size-6" aria-hidden>
      <path
        d="M4 5.5h12M4 10h12M4 14.5h7"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <circle cx="2" cy="5.5" r="1" fill="currentColor" />
      <circle cx="2" cy="10" r="1" fill="currentColor" />
      <circle cx="2" cy="14.5" r="1" fill="currentColor" />
    </svg>
  );
}

function AtlasIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" className="size-6" aria-hidden>
      <circle cx="10" cy="3.5" r="1.6" stroke="currentColor" strokeWidth="1.4" />
      <circle cx="4" cy="16" r="1.6" stroke="currentColor" strokeWidth="1.4" />
      <circle cx="16" cy="16" r="1.6" stroke="currentColor" strokeWidth="1.4" />
      <path
        d="M10 5.1V9M10 9L4 14.4M10 9l6 5.4"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

function DashboardIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" className="size-6" aria-hidden>
      <rect x="3" y="3" width="6" height="6" stroke="currentColor" strokeWidth="1.4" />
      <rect x="11" y="3" width="6" height="6" stroke="currentColor" strokeWidth="1.4" />
      <rect x="11" y="11" width="6" height="6" stroke="currentColor" strokeWidth="1.4" />
      <rect x="3" y="11" width="6" height="6" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

function CharacterIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" className="size-6" aria-hidden>
      <circle cx="10" cy="6" r="3" stroke="currentColor" strokeWidth="1.4" />
      <path
        d="M4 17c0-3.3 2.7-6 6-6s6 2.7 6 6"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

function StartIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" className="size-6" aria-hidden>
      <path d="M10 2.5 17 10l-7 7.5L3 10z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
      <circle cx="10" cy="10" r="1.6" fill="currentColor" />
    </svg>
  );
}

function CampaignIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" className="size-6" aria-hidden>
      <path d="M4 17V3.5M4 4h10l-2 3.2L14 10.5H4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function BuildsIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" className="size-6" aria-hidden>
      <path d="M10 3 16 6v4.5c0 3-2.4 5.3-6 6.5-3.6-1.2-6-3.5-6-6.500V6z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
    </svg>
  );
}

function MoreIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="currentColor" className="size-6" aria-hidden>
      <circle cx="4.5" cy="10" r="1.5" />
      <circle cx="10" cy="10" r="1.5" />
      <circle cx="15.5" cy="10" r="1.5" />
    </svg>
  );
}

export interface NavLink {
  href: string;
  label: string;
  short: string;
  icon: ReactNode;
  /** Extra paths that also mark this link as the current page. */
  also?: string[];
}

/** Always visible: header (above 980px) and the phone tab bar's first four slots. */
export const PRIMARY_LINKS: NavLink[] = [
  { href: "/start", label: "Start here", short: "Start", icon: <StartIcon /> },
  { href: "/campaign", label: "Campaign", short: "Campaign", icon: <CampaignIcon /> },
  { href: "/builds", label: "Builds", short: "Builds", icon: <BuildsIcon /> },
  { href: "/character", label: "Character", short: "Character", icon: <CharacterIcon /> },
];

/** The Endgame menu (header) and the More sheet (phone). The old routes are unchanged. */
export const ENDGAME_LINKS: NavLink[] = withoutHiddenFarm([
  { href: "/checklist", label: "Checklist", short: "Checklist", icon: <ChecklistIcon /> },
  { href: "/atlas", label: "Atlas Tree", short: "Atlas", icon: <AtlasIcon /> },
  { href: "/dashboard", label: "Farm", short: "Farm", icon: <DashboardIcon /> },
  { href: "/trade", label: "Price check", short: "Price check", icon: <ChecklistIcon /> },
]);

export const MORE_ICON = <MoreIcon />;

/** True when `pathname` is this link's page or a page under it (or one of its `also` pages, matched exactly). Home marks no link. */
export function isActive(link: NavLink, pathname: string | null): boolean {
  if (!pathname) return false;
  const p = pathname.replace(/\/+$/, "") || "/";
  return p === link.href || p.startsWith(`${link.href}/`) || (link.also ?? []).includes(p);
}
