import { buildApiHeaders } from "../utils/build-api-headers";
import { getApiTarget } from "../utils/get-api-target";

/**
 * Sends a request to /api/<appId>/* to that app's API and returns its
 * response as is (status, body, Set-Cookie), with the request's id.
 * `fetchApi` is replaced in the tests.
 */
export async function proxyRequest(
  request: Request,
  apiRoutes: Readonly<Record<string, string>>,
  fetchApi: typeof fetch = fetch,
): Promise<Response> {
  const target = getApiTarget(new URL(request.url), apiRoutes);
  if (!target) {
    const { pathname } = new URL(request.url);
    return Response.json({ message: `No API at ${pathname}` }, { status: 404 });
  }

  const requestId = crypto.randomUUID();
  const hasBody = request.method !== "GET" && request.method !== "HEAD";
  let response: Response;
  try {
    response = await fetchApi(target.url, {
      method: request.method,
      headers: buildApiHeaders(request, target.appId, requestId),
      // API bodies are small JSON: read whole, the same in workerd and Node.
      body: hasBody ? await request.arrayBuffer() : null,
      // A redirect is for the browser to follow, not the proxy.
      redirect: "manual",
    });
  } catch (error) {
    console.error(
      `[${requestId}] The ${target.appId} API is not responding`,
      error,
    );
    response = Response.json(
      { message: `The ${target.appId} API is not responding` },
      { status: 502 },
    );
  }

  // A copy, because the headers of a fetched response can't be changed.
  const proxiedResponse = new Response(response.body, response);
  proxiedResponse.headers.set("x-request-id", requestId);
  return proxiedResponse;
}
