import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { config, middleware } from "@/middleware";
import { isAuthPath, isPublicPath, safeNextPath } from "@/lib/surface/path-rules";

afterEach(() => {
  vi.unstubAllEnvs();
});

function request(path: string, sessionCookie?: string): NextRequest {
  const headers: Record<string, string> = sessionCookie ? { cookie: "op_session=" + sessionCookie } : {};
  return new NextRequest("http://localhost" + path, { headers });
}

// NextResponse.next() marks pass-through with this header; a redirect or 404 does not carry it.
function passesThrough(response: Response): boolean {
  return response.headers.get("x-middleware-next") === "1";
}

describe("isPublicPath", () => {
  it("allows client, certificate and asset paths", () => {
    for (const path of ["/s/abc", "/f/intake", "/r/tok", "/verify/OAK-7F3K-29QD", "/verify", "/_next/static/x.js", "/_next/image", "/favicon.ico"]) {
      expect(isPublicPath(path), path).toBe(true);
    }
  });

  it("rejects staff pages and look-alike prefixes", () => {
    for (const path of ["/", "/companies", "/settings", "/sign", "/forms/f1", "/verifyx", "/login", "/_next/data/x.json", "/_next/webpack-hmr"]) {
      expect(isPublicPath(path), path).toBe(false);
    }
  });
});

describe("isAuthPath", () => {
  it("matches the sign-in pages, with or without a trailing slash", () => {
    expect(isAuthPath("/login")).toBe(true);
    expect(isAuthPath("/forgot-password/")).toBe(true);
    expect(isAuthPath("/reset-password")).toBe(true);
    expect(isAuthPath("/auth/microsoft/start")).toBe(true);
    expect(isAuthPath("/auth/microsoft/callback/")).toBe(true);
  });

  it("does not match change-password, which needs a session", () => {
    expect(isAuthPath("/change-password")).toBe(false);
    expect(isAuthPath("/login/extra")).toBe(false);
  });
});

describe("safeNextPath", () => {
  it("keeps same-site relative paths", () => {
    expect(safeNextPath("/companies/c1?tab=docs")).toBe("/companies/c1?tab=docs");
  });

  it("falls back to / for anything that could leave the site", () => {
    for (const raw of ["", null, undefined, "https://example.com", "//example.com", "/\\example.com", "/a\nb"]) {
      expect(safeNextPath(raw), String(raw)).toBe("/");
    }
  });
});

describe("middleware on the public surface", () => {
  it("serves public paths", () => {
    vi.stubEnv("APP_SURFACE", "public");
    expect(passesThrough(middleware(request("/s/abc")))).toBe(true);
    for (const path of ["/s/abc/status", "/s/abc/files", "/s/abc/files/a1"]) expect(passesThrough(middleware(request(path))), path).toBe(true);
    expect(passesThrough(middleware(request("/verify/OAK-7F3K-29QD")))).toBe(true);
  });

  it("returns 404 for everything else, including sign-in pages", () => {
    vi.stubEnv("APP_SURFACE", "public");
    for (const path of ["/", "/companies", "/login", "/change-password", "/auth/microsoft/start", "/auth/microsoft/callback"]) {
      expect(middleware(request(path)).status, path).toBe(404);
    }
  });
});

describe("middleware on the public surface and server actions", () => {
  it("returns 403 for a server action call, even on a public path", () => {
    vi.stubEnv("APP_SURFACE", "public");
    const withAction = new NextRequest("http://localhost/s/abc", { method: "POST", headers: { "next-action": "abc123" } });
    expect(middleware(withAction).status).toBe(403);
  });

  it("returns 403 for an RSC payload request", () => {
    vi.stubEnv("APP_SURFACE", "public");
    const rsc = new NextRequest("http://localhost/f/intake", { method: "POST", headers: { "content-type": "text/x-component" } });
    expect(middleware(rsc).status).toBe(403);
  });

  it("does not block server actions on the staff surface", () => {
    vi.stubEnv("APP_SURFACE", "staff");
    const action = new NextRequest("http://localhost/companies", { method: "POST", headers: { "next-action": "abc", cookie: "op_session=t" } });
    expect(passesThrough(middleware(action))).toBe(true);
  });
});

describe("middleware matcher", () => {
  // Next compiles the matcher to a regular expression; this follows the same shape for these simple patterns.
  const matcher = new RegExp("^" + (config.matcher[0] ?? "") + "$");

  it("skips the public upload route, so its body is not buffered by middleware", () => {
    expect(matcher.test("/r/some-token-value/upload")).toBe(false);
    expect(matcher.test("/verify/OAK-7F3K-29QD/check")).toBe(false);
  });

  it("skips the signing page's draft save route, which carries pictures", () => {
    expect(matcher.test("/s/some-token-value/save")).toBe(false);
    for (const path of ["/s/some-token-value", "/s/some-token-value/status", "/s/some-token-value/signatures/f1"]) expect(matcher.test(path), path).toBe(true);
  });

  it("skips the public form post routes only", () => {
    for (const action of ["save-draft", "upload", "submit", "step", "entries", "remove-file", "email-draft", "email-copy", "name-check"]) expect(matcher.test("/f/hl-abc123/" + action), action).toBe(false);
    for (const path of ["/f/hl-abc123", "/f/hl-abc123/other", "/f/hl-abc123/seen"]) expect(matcher.test(path), path).toBe(true);
  });

  it("skips the staff Oakcloud backup upload route only", () => {
    expect(matcher.test("/setup/backup/import/upload")).toBe(false);
    for (const path of ["/setup/backup/import", "/setup/backup"]) expect(matcher.test(path), path).toBe(true);
  });

  it("still matches request pages, staff pages and other routes", () => {
    for (const path of ["/r/some-token-value", "/companies", "/s/abc/upload", "/r/tok/other", "/verify/OAK-7F3K-29QD"]) {
      expect(matcher.test(path), path).toBe(true);
    }
  });

  it("skips static assets", () => {
    expect(matcher.test("/_next/static/a.js")).toBe(false);
  });
});

describe("middleware on the staff surface", () => {
  it("lets sign-in pages and public paths through without a cookie", () => {
    vi.stubEnv("APP_SURFACE", "staff");
    for (const path of ["/login", "/reset-password", "/auth/microsoft/start", "/auth/microsoft/callback", "/s/abc", "/verify/x", "/_next/static/a.js"]) {
      expect(passesThrough(middleware(request(path))), path).toBe(true);
    }
  });

  it("lets /mcp through without a session cookie, since it checks the bearer token itself", () => {
    vi.stubEnv("APP_SURFACE", "staff");
    expect(passesThrough(middleware(request("/mcp")))).toBe(true);
    expect(middleware(request("/mcp/other")).status).toBe(307);
  });

  it("keeps /mcp a 404 on the public surface", () => {
    vi.stubEnv("APP_SURFACE", "public");
    expect(middleware(request("/mcp")).status).toBe(404);
  });

  it("redirects to /login with the requested path when the cookie is missing", () => {
    vi.stubEnv("APP_SURFACE", "staff");
    const response = middleware(request("/companies?tab=docs"));
    expect(response.status).toBe(307);
    const location = new URL(response.headers.get("location") ?? "", "http://localhost");
    expect(location.pathname).toBe("/login");
    expect(location.searchParams.get("next")).toBe("/companies?tab=docs");
  });

  it("lets a request with the session cookie through", () => {
    vi.stubEnv("APP_SURFACE", "staff");
    expect(passesThrough(middleware(request("/change-password", "signed-token")))).toBe(true);
  });

  it("tells a person whose session cookie has gone that the session ended, only when a was-signed-in marker is left", () => {
    const withMarker = middleware(new NextRequest("http://localhost/money/fx", { headers: { cookie: "op_session-seen=1" } }));
    expect(withMarker.headers.get("location")).toContain("/login?expired=1&next=%2Fmoney%2Ffx");
    const stranger = middleware(request("/money/fx"));
    expect(stranger.headers.get("location")).toContain("/login?next=%2Fmoney%2Ffx");
    expect(stranger.headers.get("location")).not.toContain("expired");
  });
});
