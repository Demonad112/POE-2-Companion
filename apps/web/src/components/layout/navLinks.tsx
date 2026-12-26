import type { ReactNode } from "react";
import { withoutHidden } from "@/lib/pageAvailability";

/* The header (NavBar, above 980px) uses PRIMARY_LINKS. The phone tab bar
   (MobileTabBar, 980px and below) uses PHONE_TABS and the MORE_SECTIONS sheet. */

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
      <path d="M10 3 16 6v4.5c0 3-2.4 5.3-6 6.5-3.6-1.2-6-3.5-6-6.5V6z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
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

function TradeIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" className="size-6" aria-hidden>
      <path d="M3 7h13M12.5 3.5 16 7l-3.5 3.5M17 13H4M7.5 9.5 4 13l3.5 3.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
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
  /** Other pages this link is current on (the Reliquary belongs to Campaign). */
  also?: readonly string[];
}

/** The header's plain links, above 980px. */
export const PRIMARY_LINKS: NavLink[] = withoutHidden([
  { href: "/start", label: "Start here", short: "Start", icon: <StartIcon /> },
  { href: "/campaign", label: "Campaign", short: "Campaign", icon: <CampaignIcon />, also: ["/reliquary"] },
  { href: "/checklist", label: "Checklist", short: "Checklist", icon: <ChecklistIcon /> },
  { href: "/atlas", label: "Atlas", short: "Atlas", icon: <AtlasIcon /> },
  { href: "/dashboard", label: "Farm", short: "Farm", icon: <DashboardIcon /> },
  { href: "/builds", label: "Builds", short: "Builds", icon: <BuildsIcon /> },
  { href: "/character", label: "Character", short: "Character", icon: <CharacterIcon /> },
  { href: "/trade", label: "Trade", short: "Trade", icon: <TradeIcon /> },
]);

export const MORE_ICON = <MoreIcon />;

/** The phone tab bar's four links (More is the fifth slot). */
export const PHONE_TABS: NavLink[] = [
  { href: "/", label: "Home", short: "Home", icon: <HomeIcon /> },
  { href: "/campaign", label: "Campaign", short: "Campaign", icon: <CampaignIcon />, also: ["/reliquary"] },
  { href: "/checklist", label: "Checklist", short: "Checklist", icon: <ChecklistIcon /> },
  { href: "/character", label: "Character", short: "Character", icon: <CharacterIcon /> },
];

export interface NavSection {
  title: string;
  links: NavLink[];
}

/** The phone More sheet: every route that is not a tab. */
export const MORE_SECTIONS: NavSection[] = [
  {
    title: "Guides & tools",
    links: withoutHidden([
      { href: "/atlas", label: "Atlas Tree", short: "Atlas", icon: <AtlasIcon /> },
      { href: "/reliquary", label: "Campaign Reliquary", short: "Reliquary", icon: <CampaignIcon /> },
      { href: "/dashboard", label: "Farm", short: "Farm", icon: <DashboardIcon /> },
      { href: "/start", label: "Start here", short: "Start", icon: <StartIcon /> },
      { href: "/builds", label: "Builds", short: "Builds", icon: <BuildsIcon /> },
      { href: "/trade", label: "Trade search", short: "Trade", icon: <TradeIcon /> },
      { href: "/whats-new", label: "What's new", short: "New", icon: <ChecklistIcon /> },
      { href: "/methodology", label: "Methodology", short: "Method", icon: <ChecklistIcon /> },
    ]),
  },
];

/** True when `pathname` is this link's page, a page under it, or one of its `also` pages. Only the phone Home tab marks Home. */
export function isActive(link: NavLink, pathname: string | null): boolean {
  if (!pathname) return false;
  const p = pathname.replace(/\/+$/, "") || "/";
  if (link.href === "/") return p === "/";
  return [link.href, ...(link.also ?? [])].some((href) => p === href || p.startsWith(`${href}/`));
}
