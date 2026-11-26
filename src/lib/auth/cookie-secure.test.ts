import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  isCookieSecure,
  sessionCookieName,
  SESSION_COOKIE_NAME_PLAIN,
  SESSION_COOKIE_NAME_SECURE,
} from "./cookie-secure";

const KEYS = ["COOKIE_SECURE", "APP_URL"] as const;
const ORIGINAL: Record<string, string | undefined> = {};

beforeEach(() => {
  for (const key of KEYS) {
    ORIGINAL[key] = process.env[key];
    delete process.env[key];
  }
});

afterEach(() => {
  for (const key of KEYS) {
    if (ORIGINAL[key] === undefined) delete process.env[key];
    else process.env[key] = ORIGINAL[key];
  }
});

describe("isCookieSecure", () => {
  it("is true when COOKIE_SECURE=true, even over http", () => {
    process.env.COOKIE_SECURE = "true";
    process.env.APP_URL = "http://localhost:3100";
    expect(isCookieSecure()).toBe(true);
  });

  it("is false when COOKIE_SECURE=false, even over https", () => {
    process.env.COOKIE_SECURE = "false";
    process.env.APP_URL = "https://portal.example.test";
    expect(isCookieSecure()).toBe(false);
  });

  it("follows APP_URL when COOKIE_SECURE is unset", () => {
    process.env.APP_URL = "https://portal.example.test";
    expect(isCookieSecure()).toBe(true);
    process.env.APP_URL = "http://localhost:3100";
    expect(isCookieSecure()).toBe(false);
  });

  it("is false when neither variable is set", () => {
    expect(isCookieSecure()).toBe(false);
  });

  it("treats other COOKIE_SECURE values as unset", () => {
    process.env.COOKIE_SECURE = "yes";
    process.env.APP_URL = "https://portal.example.test";
    expect(isCookieSecure()).toBe(true);
  });
});

describe("sessionCookieName", () => {
  it("uses the __Host- name when cookies are secure", () => {
    process.env.COOKIE_SECURE = "true";
    expect(sessionCookieName()).toBe(SESSION_COOKIE_NAME_SECURE);
    expect(SESSION_COOKIE_NAME_SECURE).toBe("__Host-op_session");
  });

  it("uses the plain name when cookies are not secure", () => {
    process.env.COOKIE_SECURE = "false";
    expect(sessionCookieName()).toBe(SESSION_COOKIE_NAME_PLAIN);
    expect(SESSION_COOKIE_NAME_PLAIN).toBe("op_session");
  });
});
