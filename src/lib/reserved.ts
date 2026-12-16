/** League addresses live at the site root, so these words can never be league slugs. */
export const RESERVED_SLUGS = new Set([
  "", "about", "account", "admin", "api", "app", "assets", "favicon.ico", "help", "l", "leagues", "login", "logout",
  "manage", "match", "me", "media", "new", "pitchos", "reys", "pricing", "privacy", "robots.txt", "search", "settings",
  "signup", "sitemap.xml", "static", "support", "terms", "_next",
]);
export const isReserved = (slug: string) => RESERVED_SLUGS.has(slug) || slug.startsWith("_");
