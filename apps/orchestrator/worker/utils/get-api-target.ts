/** Where a request to /api/<appId>/<path> goes, and for which app. */
export interface ApiTarget {
  appId: string;
  url: URL;
}

/**
 * Finds the API behind a hub URL: `/api/<appId>/<path>?<query>` goes to
 * `<API url>/<path>?<query>`. Undefined if the path isn't under /api/ or no
 * API serves that appId.
 */
export function getApiTarget(
  url: URL,
  apiRoutes: Readonly<Record<string, string>>,
): ApiTarget | undefined {
  const match = /^\/api\/([^/]+)(\/.*)?$/.exec(url.pathname);
  if (!match) {
    return undefined;
  }
  const [, appId = "", path = "/"] = match;
  // Own keys only: "toString" is in every object, but it isn't an app.
  const apiUrl = Object.hasOwn(apiRoutes, appId) ? apiRoutes[appId] : undefined;
  if (apiUrl === undefined) {
    return undefined;
  }
  const apiOrigin = apiUrl.replace(/\/$/, "");
  return { appId, url: new URL(`${apiOrigin}${path}${url.search}`) };
}
