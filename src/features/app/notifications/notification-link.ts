/**
 * Where a tap on a notification goes.
 *
 * Services store the target in the row's `link_url`; older rows and a few
 * writers carry it in `data.linkUrl`, or only name the resource in
 * `data.resourceId`. The first usable one wins, in that order.
 *
 * A link is followed by the router, so only a path inside this app counts: a
 * single leading `/`, never `//` or `/\` (both read as another host), no
 * control character, and never an absolute URL. Anything else is ignored and
 * the next source is tried.
 */
export function safeInternalPath(raw: unknown): string | null {
  if (typeof raw !== "string" || raw.length === 0 || raw.length > 2000) {
    return null;
  }
  if (!raw.startsWith("/") || raw.startsWith("//") || raw.startsWith("/\\")) {
    return null;
  }
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001f\u007f]/.test(raw)) return null;
  return raw;
}

export function notificationLink(
  rowLinkUrl: unknown,
  data: { linkUrl?: unknown } | null | undefined,
  fallback: string
): string {
  return safeInternalPath(rowLinkUrl) ?? safeInternalPath(data?.linkUrl) ?? fallback;
}
