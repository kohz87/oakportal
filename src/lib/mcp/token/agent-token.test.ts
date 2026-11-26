import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { buildAgentToken } from "./build-agent-token";
import { expiryFromDays } from "./expiry-from-days";
import { hashAgentToken } from "./hash-agent-token";
import { tokenStatus } from "./token-status";

describe("agent tokens", () => {
  it("builds a prefixed token whose stored form is its SHA-256 and whose prefix is eight characters", () => {
    const built = buildAgentToken();
    expect(built.token.startsWith("oak_")).toBe(true);
    expect(built.prefix).toBe(built.token.slice(0, 8));
    expect(built.hash).toBe(createHash("sha256").update(built.token).digest("hex"));
    expect(built.hash).toBe(hashAgentToken(built.token));
    expect(buildAgentToken().token).not.toBe(built.token);
  });

  it("reports revoked before expired, and active until the expiry moment", () => {
    const now = new Date("2026-11-27T00:00:00Z");
    expect(tokenStatus({ revokedAt: now, expiresAt: null }, now)).toBe("REVOKED");
    expect(tokenStatus({ revokedAt: now, expiresAt: new Date("2020-01-01") }, now)).toBe("REVOKED");
    expect(tokenStatus({ revokedAt: null, expiresAt: now }, now)).toBe("EXPIRED");
    expect(tokenStatus({ revokedAt: null, expiresAt: new Date(now.getTime() + 1) }, now)).toBe("ACTIVE");
    expect(tokenStatus({ revokedAt: null, expiresAt: null }, now)).toBe("ACTIVE");
  });

  it("computes the expiry from days, or none", () => {
    const now = new Date("2026-11-27T00:00:00Z");
    expect(expiryFromDays(null, now)).toBeNull();
    expect(expiryFromDays(30, now)?.toISOString()).toBe("2026-12-27T00:00:00.000Z");
  });
});
