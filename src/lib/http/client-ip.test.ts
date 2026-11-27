import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { signSocketIp } from "@/server/mcp/auth/sign-socket-ip";
import { clientIp } from "./client-ip";

const SECRET = "test-only-secret-0123456789abcdef0123";
const original = { secret: process.env.SESSION_SECRET, proxy: process.env.TRUST_PROXY };

beforeEach(() => {
  process.env.SESSION_SECRET = SECRET;
  delete process.env.TRUST_PROXY;
});
afterEach(() => {
  if (original.secret === undefined) delete process.env.SESSION_SECRET;
  else process.env.SESSION_SECRET = original.secret;
  if (original.proxy === undefined) delete process.env.TRUST_PROXY;
  else process.env.TRUST_PROXY = original.proxy;
});

const headers = (ip: string, sig?: string) =>
  new Headers({ "x-oak-socket-ip": ip, ...(sig ? { "x-oak-socket-sig": sig } : {}) });

describe("clientIp", () => {
  it("returns the socket address when its signature checks out", () => {
    expect(clientIp(headers("203.0.113.7", signSocketIp("203.0.113.7", SECRET)))).toBe("203.0.113.7");
  });
  it("ignores an address with no signature or a wrong one", () => {
    expect(clientIp(headers("203.0.113.7"))).toBeUndefined();
    expect(clientIp(headers("203.0.113.7", "abc"))).toBeUndefined();
    expect(clientIp(headers("203.0.113.7", signSocketIp("198.51.100.9", SECRET)))).toBeUndefined();
  });
  it("uses the rightmost forwarded entry only when TRUST_PROXY is true", () => {
    const h = new Headers({ "x-forwarded-for": "198.51.100.1, 198.51.100.9" });
    expect(clientIp(h)).toBeUndefined();
    process.env.TRUST_PROXY = "true";
    expect(clientIp(h)).toBe("198.51.100.9");
  });
});
