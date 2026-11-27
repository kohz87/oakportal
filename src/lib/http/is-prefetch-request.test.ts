import { describe, expect, it } from "vitest";
import { isPrefetchRequest } from "./is-prefetch-request";

describe("isPrefetchRequest", () => {
  it("recognises Chrome prefetch and prerender, the old Purpose header and the Next.js router prefetch", () => {
    expect(isPrefetchRequest(new Headers({ "sec-purpose": "prefetch" }))).toBe(true);
    expect(isPrefetchRequest(new Headers({ "sec-purpose": "prefetch;prerender" }))).toBe(true);
    expect(isPrefetchRequest(new Headers({ purpose: "prefetch" }))).toBe(true);
    expect(isPrefetchRequest(new Headers({ "next-router-prefetch": "1" }))).toBe(true);
  });

  it("does not treat an ordinary request as a prefetch", () => {
    expect(isPrefetchRequest(new Headers())).toBe(false);
    expect(isPrefetchRequest(new Headers({ "sec-fetch-dest": "image" }))).toBe(false);
  });
});
