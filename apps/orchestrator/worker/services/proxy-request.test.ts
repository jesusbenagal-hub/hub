import { afterEach, describe, expect, it, vi } from "vitest";

import { proxyRequest } from "./proxy-request";

const apiRoutes = {
  auth: "http://auth.test",
  "lista-compra": "http://lista-compra.test",
};

/** A fake API: answers `response` and keeps the request it got. */
function fakeApi(response = new Response("{}")) {
  const fetchApi = vi.fn<typeof fetch>().mockResolvedValue(response);
  const sentRequest = () => {
    const [input, init] = fetchApi.mock.calls[0] ?? [];
    if (input === undefined) {
      throw new Error("The API got no request");
    }
    return new Request(input, init);
  };
  return { fetchApi, sentRequest };
}

function hubRequest(path: string, init?: RequestInit) {
  return new Request(`https://hub.test${path}`, init);
}

describe("proxyRequest", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("sends the request to its app's API, method and body included", async () => {
    const { fetchApi, sentRequest } = fakeApi();

    await proxyRequest(
      hubRequest("/api/lista-compra/items?page=2", {
        method: "POST",
        body: '{"name":"Leche"}',
      }),
      apiRoutes,
      fetchApi,
    );

    const sent = sentRequest();
    expect(sent.url).toBe("http://lista-compra.test/items?page=2");
    expect(sent.method).toBe("POST");
    expect(await sent.text()).toBe('{"name":"Leche"}');
  });

  it("answers 404 without calling any API when no API serves the path", async () => {
    const { fetchApi } = fakeApi();

    const response = await proxyRequest(
      hubRequest("/api/gastos/expenses"),
      apiRoutes,
      fetchApi,
    );

    expect(response.status).toBe(404);
    expect(fetchApi).not.toHaveBeenCalled();
  });

  it("turns the hub_at cookie into an Authorization header", async () => {
    const { fetchApi, sentRequest } = fakeApi();

    await proxyRequest(
      hubRequest("/api/lista-compra/items", {
        headers: { cookie: "hub_at=the-token; theme=dark" },
      }),
      apiRoutes,
      fetchApi,
    );

    expect(sentRequest().headers.get("authorization")).toBe("Bearer the-token");
  });

  it("drops an Authorization header the browser sent", async () => {
    const { fetchApi, sentRequest } = fakeApi();

    await proxyRequest(
      hubRequest("/api/lista-compra/items", {
        headers: { authorization: "Bearer forged" },
      }),
      apiRoutes,
      fetchApi,
    );

    expect(sentRequest().headers.has("authorization")).toBe(false);
  });

  it("sends the browser's cookies to auth-service only", async () => {
    const cookie = "hub_at=a; hub_rt=r";
    const toAuth = fakeApi();
    const toApp = fakeApi();

    await proxyRequest(
      hubRequest("/api/auth/refresh", { headers: { cookie } }),
      apiRoutes,
      toAuth.fetchApi,
    );
    await proxyRequest(
      hubRequest("/api/lista-compra/items", { headers: { cookie } }),
      apiRoutes,
      toApp.fetchApi,
    );

    expect(toAuth.sentRequest().headers.get("cookie")).toBe(cookie);
    expect(toApp.sentRequest().headers.has("cookie")).toBe(false);
  });

  it("gives the request an id that the API and the browser both see", async () => {
    const { fetchApi, sentRequest } = fakeApi();

    const response = await proxyRequest(
      hubRequest("/api/auth/me"),
      apiRoutes,
      fetchApi,
    );

    const requestId = response.headers.get("x-request-id");
    expect(requestId).toMatch(/^[0-9a-f-]{36}$/);
    expect(sentRequest().headers.get("x-request-id")).toBe(requestId);
  });

  it("returns the API's response as is, cookies included", async () => {
    const headers = new Headers();
    headers.append("set-cookie", "hub_at=new; Path=/api");
    headers.append("set-cookie", "hub_rt=new; Path=/api/auth");
    const { fetchApi } = fakeApi(
      new Response('{"id":"1"}', { status: 201, headers }),
    );

    const response = await proxyRequest(
      hubRequest("/api/auth/google", { method: "POST" }),
      apiRoutes,
      fetchApi,
    );

    expect(response.status).toBe(201);
    expect(await response.text()).toBe('{"id":"1"}');
    expect(response.headers.getSetCookie()).toEqual([
      "hub_at=new; Path=/api",
      "hub_rt=new; Path=/api/auth",
    ]);
  });

  it("answers 502 when the API doesn't respond", async () => {
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => undefined);
    const fetchApi = vi
      .fn<typeof fetch>()
      .mockRejectedValue(new TypeError("fetch failed"));

    const response = await proxyRequest(
      hubRequest("/api/auth/me"),
      apiRoutes,
      fetchApi,
    );

    expect(response.status).toBe(502);
    expect(await response.json()).toEqual({
      message: "The auth API is not responding",
    });
    expect(consoleError).toHaveBeenCalledOnce();
  });
});
