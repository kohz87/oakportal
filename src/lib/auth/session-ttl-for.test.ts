import { describe, expect, it } from "vitest";
import { REMEMBER_SESSION_TTL_MS, SESSION_TTL_MS } from "./session-ttl";
import { sessionTtlFor } from "./session-ttl-for";

describe("sessionTtlFor", () => {
  it("lasts 12 hours without Keep me signed in", () => {
    expect(sessionTtlFor(false)).toBe(SESSION_TTL_MS);
    expect(SESSION_TTL_MS).toBe(12 * 60 * 60 * 1000);
  });

  it("lasts 14 days with Keep me signed in", () => {
    expect(sessionTtlFor(true)).toBe(REMEMBER_SESSION_TTL_MS);
    expect(REMEMBER_SESSION_TTL_MS).toBe(14 * 24 * 60 * 60 * 1000);
  });
});
