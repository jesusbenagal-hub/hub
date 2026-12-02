import { describe, expect, it } from "vitest";

import { getApiTarget } from "./get-api-target";

const apiRoutes = {
  auth: "http://localhost:3000",
  "lista-compra": "https://lista-compra-api.example.com/",
};

function targetOf(path: string) {
  const target = getApiTarget(
    new URL(path, "https://hub.example.com"),
    apiRoutes,
  );
  return target && { appId: target.appId, url: target.url.href };
}

describe("getApiTarget", () => {
  it("sends /api/<appId>/<path> to <API url>/<path>", () => {
    expect(targetOf("/api/auth/me")).toEqual({
      appId: "auth",
      url: "http://localhost:3000/me",
    });
  });

  it("keeps the query string", () => {
    expect(targetOf("/api/lista-compra/items?page=2")).toEqual({
      appId: "lista-compra",
      url: "https://lista-compra-api.example.com/items?page=2",
    });
  });

  it("keeps the whole path, dots included", () => {
    expect(targetOf("/api/auth/.well-known/jwks.json")?.url).toBe(
      "http://localhost:3000/.well-known/jwks.json",
    );
  });

  it("sends /api/<appId> to the API's root", () => {
    expect(targetOf("/api/auth")?.url).toBe("http://localhost:3000/");
  });

  it.each([
    "/api/gastos/expenses",
    "/api/toString/x",
    "/api/",
    "/lista-compra",
  ])("finds no API for %s", (path) => {
    expect(targetOf(path)).toBeUndefined();
  });
});
