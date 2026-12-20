import type { ReactNode } from "react";
import { withoutHiddenFarm } from "@/lib/farmAvailability";

/* The header (NavBar, above 980px) uses PRIMARY_LINKS and ENDGAME_LINKS. The
   phone tab bar (MobileTabBar, 980px and below) uses PHONE_TABS and the
   MORE_SECTIONS sheet, so endgame tools sit in the bar instead of under More. */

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

function HomeIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" className="size-6" aria-hidden>
      <path d="M3 9.5 10 3.5l7 6V17H12.5v-4.5h-5V17H3z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
    </svg>
  );
}

function ProgressIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" className="size-6" aria-hidden>
      <path d="M3 16.5h3.5V12H10V7.5h3.5V3.5H17" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="17" cy="3.5" r="1.3" fill="currentColor" />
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
  { href: "/trade", label: "Trade search", short: "Trade", icon: <ChecklistIcon /> },
]);

export const MORE_ICON = <MoreIcon />;

/**
 * The phone tab bar's four links (More is the fifth slot). Progress opens the
 * Checklist and stays current on Campaign and the Atlas, which sit at the top
 * of the More sheet.
 */
export const PHONE_TABS: NavLink[] = [
  { href: "/", label: "Home", short: "Home", icon: <HomeIcon /> },
  { href: "/checklist", label: "Progress", short: "Progress", icon: <ProgressIcon />, also: ["/campaign", "/atlas"] },
  { href: "/character", label: "Character", short: "Character", icon: <CharacterIcon /> },
  { href: "/builds", label: "Builds", short: "Builds", icon: <BuildsIcon /> },
];

export interface NavSection {
  title: string;
  links: NavLink[];
}

/** The phone More sheet: every route that is not a tab, plus the Progress pages one tap away. */
export const MORE_SECTIONS: NavSection[] = [
  {
    title: "Progression",
    links: withoutHiddenFarm([
      { href: "/checklist", label: "Checklist", short: "Checklist", icon: <ChecklistIcon /> },
      { href: "/campaign", label: "Campaign", short: "Campaign", icon: <CampaignIcon /> },
      { href: "/atlas", label: "Atlas Tree", short: "Atlas", icon: <AtlasIcon /> },
      { href: "/dashboard", label: "Farm", short: "Farm", icon: <DashboardIcon /> },
    ]),
  },
  {
    title: "Guides & tools",
    links: [
      { href: "/start", label: "Start here", short: "Start", icon: <StartIcon /> },
      { href: "/trade", label: "Trade search", short: "Trade", icon: <ChecklistIcon /> },
      { href: "/whats-new", label: "What's new", short: "New", icon: <ChecklistIcon /> },
      { href: "/methodology", label: "Methodology", short: "Method", icon: <ChecklistIcon /> },
    ],
  },
];

/** True when `pathname` is this link's page or a page under it (or one of its `also` pages, matched exactly). Only the phone Home tab marks Home. */
export function isActive(link: NavLink, pathname: string | null): boolean {
  if (!pathname) return false;
  const p = pathname.replace(/\/+$/, "") || "/";
  if (link.href === "/") return p === "/";
  return p === link.href || p.startsWith(`${link.href}/`) || (link.also ?? []).includes(p);
}
