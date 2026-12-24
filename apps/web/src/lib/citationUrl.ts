/** Parses `"<youtubeId>@mm:ss"` (or `h:mm:ss`) into a timestamped link. */
export function citationUrl(citation: string): { href: string; label: string } | null {
  const at = citation.lastIndexOf("@");
  if (at <= 0) return null;
  const id = citation.slice(0, at);
  const stamp = citation.slice(at + 1).split(/[–-]/)[0];
  const parts = stamp.split(":").map(Number);
  if (parts.length < 2 || parts.some((n) => !Number.isFinite(n))) return null;
  const seconds = parts.reduce((acc, n) => acc * 60 + n, 0);
  return { href: `https://youtu.be/${id}?t=${seconds}`, label: stamp };
}
