import fc from "fast-check";
import { afterEach, describe, expect, it, vi } from "vitest";
import { signSocketIp } from "@/server/mcp/auth/sign-socket-ip";
import { clientIp } from "./client-ip";

// Bug (879e039b): clientIp took a client-sent address; only the address server.mjs signed may count.
afterEach(() => {
  vi.unstubAllEnvs();
});

const ip = fc.ipV4();

describe("clientIp", () => {
  it("never believes an unsigned or wrongly signed socket address, or x-forwarded-for without TRUST_PROXY", () => {
    vi.stubEnv("SESSION_SECRET", "test-secret-test-secret-test-secret");
    vi.stubEnv("TRUST_PROXY", "false");
    fc.assert(
      fc.property(ip, ip, (claimed, other) => {
        expect(clientIp(new Headers({ "x-oak-socket-ip": claimed }))).toBeUndefined();
        expect(clientIp(new Headers({ "x-oak-socket-ip": claimed, "x-oak-socket-sig": "00" }))).toBeUndefined();
        expect(clientIp(new Headers({ "x-forwarded-for": claimed }))).toBeUndefined();
        const signedForOther = signSocketIp(other, "test-secret-test-secret-test-secret");
        if (other !== claimed) expect(clientIp(new Headers({ "x-oak-socket-ip": claimed, "x-oak-socket-sig": signedForOther }))).toBeUndefined();
      }),
    );
  });

  it("uses the signed socket address, and with TRUST_PROXY the rightmost x-forwarded-for entry", () => {
    vi.stubEnv("SESSION_SECRET", "test-secret-test-secret-test-secret");
    vi.stubEnv("TRUST_PROXY", "false");
    fc.assert(
      fc.property(ip, (a) => {
        expect(clientIp(new Headers({ "x-oak-socket-ip": a, "x-oak-socket-sig": signSocketIp(a, "test-secret-test-secret-test-secret") }))).toBe(a);
      }),
    );
    vi.stubEnv("TRUST_PROXY", "true");
    fc.assert(
      fc.property(fc.array(ip, { minLength: 1, maxLength: 4 }), (chain) => {
        expect(clientIp(new Headers({ "x-forwarded-for": chain.join(", ") }))).toBe(chain[chain.length - 1]);
      }),
    );
  });
});
