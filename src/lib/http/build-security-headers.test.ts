import { describe, expect, it } from "vitest";
import { buildSecurityHeaders } from "./build-security-headers";
import { checkBuildInputs } from "./check-build-inputs";
import { secureFromEnv } from "./secure-from-env";

const names = (env: Record<string, string | undefined>, isDev = false) => buildSecurityHeaders(env, isDev).map((header) => header.key);
const valueOf = (env: Record<string, string | undefined>, key: string) => buildSecurityHeaders(env, false).find((header) => header.key === key)?.value;

describe("secureFromEnv", () => {
  it("follows COOKIE_SECURE when set and the APP_URL scheme otherwise", () => {
    expect(secureFromEnv({ COOKIE_SECURE: "true" })).toBe(true);
    expect(secureFromEnv({ COOKIE_SECURE: "false", APP_URL: "https://portal.example.test" })).toBe(false);
    expect(secureFromEnv({ APP_URL: "https://portal.example.test" })).toBe(true);
    expect(secureFromEnv({ APP_URL: "http://localhost:3100" })).toBe(false);
    expect(secureFromEnv({})).toBe(false);
  });
});

describe("buildSecurityHeaders", () => {
  it("lets https images load (a form's image blocks) and keeps data: for drawn signatures, never plain http", () => {
    const csp = valueOf({}, "Content-Security-Policy") ?? "";
    const img = csp.split(";").map((part) => part.trim()).find((part) => part.startsWith("img-src")) ?? "";
    expect(img.split(" ")).toEqual(expect.arrayContaining(["'self'", "data:", "blob:", "https:"]));
    expect(img).not.toContain("http:");
  });

  it("sends HSTS under the same condition as Secure cookies, including the https APP_URL default", () => {
    expect(names({ APP_URL: "https://portal.example.test" })).toContain("Strict-Transport-Security");
    expect(names({ COOKIE_SECURE: "true" })).toContain("Strict-Transport-Security");
    expect(names({ COOKIE_SECURE: "false", APP_URL: "https://portal.example.test" })).not.toContain("Strict-Transport-Security");
    expect(names({ APP_URL: "http://localhost:3100" })).not.toContain("Strict-Transport-Security");
  });

  it("sends COOP only when the deployment is secure: browsers ignore it on plain HTTP and log a console error", () => {
    expect(valueOf({}, "Cross-Origin-Opener-Policy")).toBeUndefined();
    expect(valueOf({ APP_URL: "http://10.1.1.199:3100" }, "Cross-Origin-Opener-Policy")).toBeUndefined();
    expect(valueOf({ APP_URL: "https://portal.example.test" }, "Cross-Origin-Opener-Policy")).toBe("same-origin");
    expect(valueOf({ APP_SURFACE: "public", COOKIE_SECURE: "true" }, "Cross-Origin-Opener-Policy")).toBe("same-origin");
  });

  it("sends CORP same-origin on the public surface only", () => {
    expect(valueOf({ APP_SURFACE: "public" }, "Cross-Origin-Resource-Policy")).toBe("same-origin");
    expect(valueOf({}, "Cross-Origin-Resource-Policy")).toBeUndefined();
  });

  it("uses no-referrer on the public surface and same-origin on staff", () => {
    expect(valueOf({ APP_SURFACE: "public" }, "Referrer-Policy")).toBe("no-referrer");
    expect(valueOf({}, "Referrer-Policy")).toBe("same-origin");
  });

  it("allows WebAssembly (the Word editor) on the staff surface only", () => {
    expect(valueOf({}, "Content-Security-Policy")).toContain("'wasm-unsafe-eval'");
    expect(valueOf({ APP_SURFACE: "public" }, "Content-Security-Policy")).not.toContain("wasm-unsafe-eval");
  });

  it("allows eval only in development", () => {
    expect(valueOf({}, "Content-Security-Policy")).not.toContain("'unsafe-eval'");
    expect(buildSecurityHeaders({}, true).find((header) => header.key === "Content-Security-Policy")?.value).toContain("'unsafe-eval'");
  });
});

describe("checkBuildInputs", () => {
  it("logs the surface and HSTS decision and says the headers are fixed at build time", () => {
    const { lines, errors } = checkBuildInputs({ APP_SURFACE: "public", APP_URL: "https://forms.example.test" });
    expect(errors).toEqual([]);
    expect(lines.join("\n")).toContain("surface=public");
    expect(lines.join("\n")).toContain("HSTS ON");
    expect(lines.join("\n")).toContain("fixed at build time");
  });

  it("warns when no HSTS will be sent and stops on an unknown surface", () => {
    expect(checkBuildInputs({}).lines.join("\n")).toContain("WARNING");
    expect(checkBuildInputs({ APP_SURFACE: "pubic" }).errors).toHaveLength(1);
    expect(checkBuildInputs({ APP_SURFACE: "staff" }).errors).toEqual([]);
  });
});
