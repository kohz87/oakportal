import { describe, expect, it } from "vitest";
import { cookieSecureFromEnv } from "./cookie-secure-from-env";
import { isAppSource } from "./is-app-source";
import { scanRule } from "./scan-rule";

const run = (code: string) => cookieSecureFromEnv("src/x/set-cookie.ts", code);

describe("the cookie Secure flag", () => {
  it("catches secure tied to NODE_ENV", () => {
    expect(run('jar.set("a", "b", { secure: process.env.NODE_ENV === "production" });')[0].message).toContain("isCookieSecure()");
    expect(run('const secure = process.env.NODE_ENV === "production";')).toHaveLength(1);
    expect(run('const isProd = process.env.NODE_ENV === "production";\njar.set("a", "b", { secure: isProd });')).toHaveLength(1);
    expect(run('const isProd = process.env.NODE_ENV === "production";\nconst secure = isProd;\njar.set("a", "b", { secure });')).toHaveLength(2);
  });
  it("accepts isCookieSecure() and unrelated NODE_ENV use", () => {
    expect(run('jar.set("a", "b", { secure: isCookieSecure() });')).toEqual([]);
    expect(run('if (process.env.NODE_ENV !== "production") log();')).toEqual([]);
  });
  it("is clean on every file today", () => {
    expect(scanRule(cookieSecureFromEnv, ["src"], isAppSource)).toEqual([]);
  });
});
