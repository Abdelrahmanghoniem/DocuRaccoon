const HOME = "/cases";

/** Where to go after logging in. Only ever an address on this site, or a link could send people to somebody else's. */
export function returnTo(value: string | string[] | undefined, origin: string): string {
  if (typeof value !== "string" || !URL.canParse(value, origin)) return HOME;
  const url = new URL(value, origin);
  // A path of "//host" would be read as another site when it is used on its own.
  if (url.origin !== origin || url.pathname.startsWith("//")) return HOME;
  return /^\/(sign-in|sign-up|sso-callback)(\/|$)/.test(url.pathname) ? HOME : `${url.pathname}${url.search}`;
}

export const withReturn = (path: string, destination: string) =>
  destination === HOME ? path : `${path}?redirect_url=${encodeURIComponent(destination)}`;
