import { SignJWT } from "jose";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { signSessionToken, verifySessionToken } from "./session-token";

const ORIGINAL = process.env.SESSION_SECRET;
const SECRET = "unit-test-secret-abcdefghijklmnopqrstuvwxyz";

beforeEach(() => {
  process.env.SESSION_SECRET = SECRET;
});

afterEach(() => {
  if (ORIGINAL === undefined) delete process.env.SESSION_SECRET;
  else process.env.SESSION_SECRET = ORIGINAL;
});

describe("session tokens", () => {
  it("round-trips the session id", async () => {
    const token = await signSessionToken("sess_1");
    expect(await verifySessionToken(token)).toBe("sess_1");
  });

  it("rejects a token signed with a different secret", async () => {
    const token = await signSessionToken("sess_2");
    process.env.SESSION_SECRET = "another-unit-test-secret-0123456789abcdef";
    expect(await verifySessionToken(token)).toBeNull();
  });

  it("rejects a token signed with the same secret that has an audience, even when it carries a sid", async () => {
    const flow = await new SignJWT({ sid: "sess_5" })
      .setProtectedHeader({ alg: "HS256" })
      .setAudience("oakportal-microsoft-flow")
      .setExpirationTime("10m")
      .sign(new TextEncoder().encode(SECRET));
    expect(await verifySessionToken(flow)).toBeNull();
  });

  it("rejects malformed tokens", async () => {
    expect(await verifySessionToken("not-a-jwt")).toBeNull();
  });

  it("throws when SESSION_SECRET is missing", async () => {
    delete process.env.SESSION_SECRET;
    await expect(signSessionToken("sess_3")).rejects.toThrow(/SESSION_SECRET/);
  });

  it("throws when SESSION_SECRET is shorter than 32 characters", async () => {
    process.env.SESSION_SECRET = "too-short";
    await expect(signSessionToken("sess_4")).rejects.toThrow(/32 characters/);
  });
});
