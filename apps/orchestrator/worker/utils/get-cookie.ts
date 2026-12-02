/**
 * The value of one cookie in a `Cookie` header (`a=1; hub_at=xyz`), or
 * undefined if the header doesn't have it.
 */
export function getCookie(
  cookieHeader: string | null,
  name: string,
): string | undefined {
  for (const pair of cookieHeader?.split(";") ?? []) {
    const separator = pair.indexOf("=");
    if (separator !== -1 && pair.slice(0, separator).trim() === name) {
      return pair.slice(separator + 1).trim();
    }
  }
  return undefined;
}
