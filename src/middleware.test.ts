import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { middleware } from "@/middleware";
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
    for (const path of ["/s/abc", "/f/intake", "/r/tok", "/verify/OAK-7F3K-29QD", "/verify", "/_next/static/x.js", "/favicon.ico"]) {
      expect(isPublicPath(path), path).toBe(true);
    }
  });

  it("rejects staff pages and look-alike prefixes", () => {
    for (const path of ["/", "/companies", "/settings", "/sign", "/forms/f1", "/verifyx", "/login"]) {
      expect(isPublicPath(path), path).toBe(false);
    }
  });
});

describe("isAuthPath", () => {
  it("matches the sign-in pages, with or without a trailing slash", () => {
    expect(isAuthPath("/login")).toBe(true);
    expect(isAuthPath("/forgot-password/")).toBe(true);
    expect(isAuthPath("/reset-password")).toBe(true);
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
    expect(passesThrough(middleware(request("/verify/OAK-7F3K-29QD")))).toBe(true);
  });

  it("returns 404 for everything else, including sign-in pages", () => {
    vi.stubEnv("APP_SURFACE", "public");
    for (const path of ["/", "/companies", "/login", "/change-password"]) {
      expect(middleware(request(path)).status, path).toBe(404);
    }
  });
});

describe("middleware on the staff surface", () => {
  it("lets sign-in pages and public paths through without a cookie", () => {
    vi.stubEnv("APP_SURFACE", "staff");
    for (const path of ["/login", "/reset-password", "/s/abc", "/verify/x", "/_next/static/a.js"]) {
      expect(passesThrough(middleware(request(path))), path).toBe(true);
    }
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
});
