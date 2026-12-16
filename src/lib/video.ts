/**
 * Match video links. Leagues upload games to YouTube (live streams and replays),
 * so we accept any YouTube link a manager pastes and pull out the video id when there is one.
 */
const HOSTS = new Set(["youtube.com", "www.youtube.com", "m.youtube.com", "youtu.be", "www.youtu.be", "music.youtube.com"]);
const ID = /^[A-Za-z0-9_-]{11}$/;

/** Returns a clean https URL if it's a YouTube link, otherwise null. */
export function normalizeVideoUrl(raw: string | null | undefined): string | null {
  const s = (raw ?? "").trim();
  if (!s) return null;
  try {
    const u = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`);
    if (!HOSTS.has(u.hostname.toLowerCase())) return null;
    u.protocol = "https:";
    return u.toString();
  } catch {
    return null;
  }
}

/** The 11-character video id from watch, youtu.be, live, shorts and embed links. Channel links have none. */
export function youtubeId(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const u = new URL(url);
    if (!HOSTS.has(u.hostname.toLowerCase())) return null;
    const v = u.searchParams.get("v");
    if (v && ID.test(v)) return v;
    const parts = u.pathname.split("/").filter(Boolean);
    if (u.hostname.toLowerCase().endsWith("youtu.be") && parts[0] && ID.test(parts[0])) return parts[0];
    const i = parts.findIndex((p) => ["live", "shorts", "embed", "v"].includes(p));
    if (i >= 0 && parts[i + 1] && ID.test(parts[i + 1])) return parts[i + 1];
  } catch {}
  return null;
}

export const youtubeThumb = (id: string) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
export const youtubeEmbed = (id: string) => `https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1`;
