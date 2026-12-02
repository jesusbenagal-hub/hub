import { getCookie } from "./get-cookie";

// The access token's cookie. Same name as ACCESS_TOKEN_COOKIE in
// auth-service (src/auth/auth-cookies.ts), which sets it.
const ACCESS_TOKEN_COOKIE = "hub_at";

// The only API that gets the browser's cookies: it reads the refresh token.
const AUTH_APP_ID = "auth";

/**
 * The headers a request takes to its API: the browser's, with the access
 * token moved from its cookie to `Authorization: Bearer` (the only place an
 * API looks for it) and an id to follow the request in the logs.
 */
export function buildApiHeaders(
  request: Request,
  appId: string,
  requestId: string,
): Headers {
  const headers = new Headers(request.headers);
  // fetch sets Host from the API's URL.
  headers.delete("host");
  // The API trusts only the token the proxy writes, not one the browser sent.
  headers.delete("authorization");
  const accessToken = getCookie(
    request.headers.get("cookie"),
    ACCESS_TOKEN_COOKIE,
  );
  if (accessToken) {
    headers.set("authorization", `Bearer ${accessToken}`);
  }
  if (appId !== AUTH_APP_ID) {
    headers.delete("cookie");
  }
  headers.set("x-request-id", requestId);
  return headers;
}
