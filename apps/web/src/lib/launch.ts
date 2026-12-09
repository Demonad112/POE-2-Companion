/** The launch strip's state and wording. Pure: the clock and the zone come in as arguments. */

export const DAY_MS = 86_400_000;
/** How long the "1.0 is live" strip stays after the launch instant. */
export const LIVE_WINDOW_MS = 7 * DAY_MS;

export type LaunchPhase = "before" | "live" | "hidden";

export function launchPhase(now: number, launchAt: number): LaunchPhase {
  if (now < launchAt) return "before";
  return now < launchAt + LIVE_WINDOW_MS ? "live" : "hidden";
}

/** "Fri, Dec 11, 1:00 PM" in `timeZone` (the viewer's zone when omitted). */
export function formatLaunchLocal(launchAt: number, timeZone?: string, locale = "en-US"): string {
  return new Intl.DateTimeFormat(locale, {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone,
  }).format(launchAt);
}

/** "19:00" in UTC. */
export function formatLaunchUtc(launchAt: number, locale = "en-US"): string {
  return new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "UTC" }).format(launchAt);
}

/** The strip's sentence before launch. Without a zone it shows UTC only (the server render). */
export function launchText(launchAt: number, timeZone?: string): string {
  const utc = formatLaunchUtc(launchAt);
  return timeZone
    ? `Conquerors of Wraeclast starts ${formatLaunchLocal(launchAt, timeZone)} your time (${utc} UTC)`
    : `Conquerors of Wraeclast starts ${formatLaunchLocal(launchAt, "UTC")} UTC`;
}
