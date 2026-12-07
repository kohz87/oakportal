import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { allowedRedirectHosts } from "./allowed-redirect-hosts";
import { ipBucket } from "./ip-bucket";
import { secureFromEnv } from "./secure-from-env";
import { trustedRedirectBase } from "./trusted-redirect-base";

// Bugs pinned here: signed-out redirects went to localhost or to a rewritten proxy host (5dbbabc2, 27c4f376, a768dfb8: a redirect
// may only keep an allowed host, otherwise it uses APP_URL); IPv6 visitors had billions of rate-limit buckets (07fd79a1);
// HSTS and secure cookies followed different rules (07fd79a1).
const hostName = fc.constantFrom("localhost", "127.0.0.1", "10.1.1.199", "portal.example.com", "evil.example.net", "[::1]");
const port = fc.option(fc.integer({ min: 1, max: 65535 }), { nil: undefined });
const requestHost = fc.tuple(hostName, port).map(([h, p]) => (p === undefined ? h : h + ":" + p));

const env = fc.record({
  APP_URL: fc.constantFrom("https://portal.example.com", "http://10.1.1.199:3200"),
  APP_EXTRA_ORIGINS: fc.constantFrom("", "http://portal.example.com:8443", "https://other.example.org,http://192.168.0.5:3200"),
  BIND_HOST: fc.constantFrom("", "0.0.0.0", "127.0.0.1", "localhost", "::1", "10.1.1.199"),
  PORT: fc.constantFrom("3100", "3200"),
});

describe("trustedRedirectBase (bug: a redirect could keep an address the install does not own)", () => {
  it("returns an allowed host with its own scheme, or else the APP_URL origin, never anything else", () => {
    fc.assert(
      fc.property(requestHost, env, (host, e) => {
        const allowed = allowedRedirectHosts(e);
        const base = trustedRedirectBase(host, e);
        const appOrigin = new URL(e.APP_URL).origin;
        if (allowed.has(host.toLowerCase())) expect(base).toBe(allowed.get(host.toLowerCase()) + "//" + host.toLowerCase());
        else expect(base).toBe(appOrigin);
      }),
      { numRuns: 300 },
    );
  });

  it("never offers a loopback bind address as a place to send a visitor once APP_URL is set", () => {
    fc.assert(
      fc.property(fc.constantFrom("127.0.0.1", "localhost", "::1", "127.0.0.5"), fc.constantFrom("3100", "3200"), (bind, p) => {
        const hosts = [...allowedRedirectHosts({ APP_URL: "https://portal.example.com", BIND_HOST: bind, PORT: p }).keys()];
        expect(hosts).toEqual(["portal.example.com"]);
      }),
    );
  });

  it("falls back to null when nothing is configured and the host is unknown", () => {
    expect(trustedRedirectBase("evil.example.net", {})).toBeNull();
  });
});

describe("ipBucket (bug: every address of an IPv6 visitor was its own rate-limit bucket)", () => {
  const group = fc.integer({ min: 0, max: 0xffff }).map((n) => n.toString(16));
  it("puts two addresses of the same /64 in one bucket and different /64s apart", () => {
    fc.assert(
      fc.property(fc.array(group, { minLength: 4, maxLength: 4 }), fc.array(group, { minLength: 4, maxLength: 4 }), fc.array(group, { minLength: 4, maxLength: 4 }), (net, host1, host2) => {
        const a = ipBucket([...net, ...host1].join(":"));
        const b = ipBucket([...net, ...host2].join(":"));
        expect(a).toBe(b);
        const other = [(parseInt(net[0]!, 16) + 1) % 0x10000, ...net.slice(1).map((g) => parseInt(g, 16))].map((n) => n.toString(16));
        expect(ipBucket([...other, ...host1].join(":"))).not.toBe(a);
      }),
      { numRuns: 200 },
    );
  });

  it("keeps an IPv4 address whole", () => {
    fc.assert(
      fc.property(fc.ipV4(), (ip) => {
        expect(ipBucket(ip)).toBe(ip);
      }),
    );
  });
});

describe("secureFromEnv (bug: HSTS and secure cookies did not share one rule)", () => {
  it("follows COOKIE_SECURE when it says true or false, and APP_URL's scheme otherwise", () => {
    fc.assert(
      fc.property(fc.constantFrom("true", "false", "", undefined, "yes"), fc.constantFrom("https://a.example.com", "http://a.example.com", "", undefined), (flag, url) => {
        const secure = secureFromEnv({ COOKIE_SECURE: flag, APP_URL: url });
        if (flag === "true") expect(secure).toBe(true);
        else if (flag === "false") expect(secure).toBe(false);
        else expect(secure).toBe((url ?? "").startsWith("https://"));
      }),
    );
  });
});
