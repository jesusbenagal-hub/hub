import { describe, expect, it } from "vitest";

import { getCookie } from "./get-cookie";

describe("getCookie", () => {
  it.each([
    { label: "the only cookie", header: "hub_at=abc", expected: "abc" },
    {
      label: "one among several",
      header: "a=1; hub_at=abc; b=2",
      expected: "abc",
    },
    { label: "a value with =", header: "hub_at=a=b", expected: "a=b" },
    { label: "no such cookie", header: "a=1; hub_rt=xyz", expected: undefined },
    {
      label: "a cookie whose name ends the same",
      header: "x_hub_at=abc",
      expected: undefined,
    },
    { label: "no Cookie header", header: null, expected: undefined },
  ])("reads $label", ({ header, expected }) => {
    expect(getCookie(header, "hub_at")).toBe(expected);
  });
});
