import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { sameHostRedirect } from "./same-host-redirect";

const req = (host?: string, extra: Record<string, string> = {}) =>
  new NextRequest("http://127.0.0.1:3200/companies", { headers: { ...(host ? { host } : {}), ...extra } });
const LAN = { APP_URL: "http://10.1.1.199:3200", BIND_HOST: "0.0.0.0", PORT: "3200" };
const location = (r: ReturnType<typeof sameHostRedirect>) => r.headers.get("location");

describe("sameHostRedirect", () => {
  it("keeps a LAN visitor on the APP_URL address they used (no proxy)", () => {
    const response = sameHostRedirect(req("10.1.1.199:3200"), "/login?next=%2Fcompanies", 307, LAN);
    expect(response.status).toBe(307);
    expect(location(response)).toBe("http://10.1.1.199:3200/login?next=%2Fcompanies");
  });

  it("can answer 303", () => {
    expect(sameHostRedirect(req("10.1.1.199:3200"), "/companies", 303, LAN).status).toBe(303);
  });

  it("keeps the address the server binds to, even when APP_URL names another", () => {
    const env = { APP_URL: "https://portal.kopilane.example", BIND_HOST: "10.1.1.199", PORT: "3200" };
    expect(location(sameHostRedirect(req("10.1.1.199:3200"), "/login", 307, env))).toBe("http://10.1.1.199:3200/login");
  });

  it("uses APP_URL when a proxy rewrites Host to the upstream address", () => {
    const env = { APP_URL: "https://portal.kopilane.example", BIND_HOST: "0.0.0.0", PORT: "3100" };
    expect(location(sameHostRedirect(req("127.0.0.1:3100"), "/login", 307, env))).toBe("https://portal.kopilane.example/login");
  });

  it("uses APP_URL, not 127.0.0.1, when the server binds to a loopback address behind a proxy", () => {
    for (const bind of ["127.0.0.1", "localhost", "::1"]) {
      const env = { APP_URL: "https://portal.kopilane.example", BIND_HOST: bind, PORT: "3100" };
      expect(location(sameHostRedirect(req("127.0.0.1:3100"), "/login", 307, env))).toBe("https://portal.kopilane.example/login");
      expect(location(sameHostRedirect(req("localhost:3100"), "/login", 307, env))).toBe("https://portal.kopilane.example/login");
    }
  });

  it("still allows a loopback bind in local development (no APP_URL)", () => {
    const env = { BIND_HOST: "127.0.0.1", PORT: "3200" };
    expect(location(sameHostRedirect(req("127.0.0.1:3200"), "/login", 307, env))).toBe("http://127.0.0.1:3200/login");
  });

  it("uses APP_URL's scheme when the request host matches it", () => {
    const env = { APP_URL: "https://portal.kopilane.example" };
    expect(location(sameHostRedirect(req("portal.kopilane.example"), "/login", 307, env))).toBe("https://portal.kopilane.example/login");
  });

  it("ignores a Host that is not allowed or not a plain host[:port]", () => {
    expect(location(sameHostRedirect(req("evil.example"), "/login", 307, LAN))).toBe("http://10.1.1.199:3200/login");
    expect(location(sameHostRedirect(req("evil.example/x@y"), "/login", 307, LAN))).toBe("http://10.1.1.199:3200/login");
  });

  it("ignores X-Forwarded-Host unless TRUST_PROXY=true", () => {
    const headers = { "x-forwarded-host": "10.1.1.199:3200" };
    expect(location(sameHostRedirect(req("127.0.0.1:3200", headers), "/login", 307, { ...LAN, APP_URL: "http://10.1.1.199:3200/" }))).toBe("http://10.1.1.199:3200/login");
    const env = { APP_URL: "https://portal.kopilane.example", PORT: "3100" };
    expect(location(sameHostRedirect(req("127.0.0.1:3100", { "x-forwarded-host": "evil.example" }), "/login", 307, { ...env, TRUST_PROXY: "true" }))).toBe("https://portal.kopilane.example/login");
    expect(location(sameHostRedirect(req("127.0.0.1:3100", { "x-forwarded-host": "portal.kopilane.example" }), "/login", 307, { ...env, TRUST_PROXY: "true" }))).toBe("https://portal.kopilane.example/login");
  });

  it("falls back to the request URL when APP_URL is unset and the host is unknown", () => {
    expect(location(sameHostRedirect(req("evil.example"), "/login", 307, {}))).toBe("http://localhost:3200/login");
  });
});
