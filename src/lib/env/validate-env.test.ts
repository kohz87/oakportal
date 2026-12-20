import { describe, expect, it } from "vitest";
import { validateEnv } from "./validate-env";

const SESSION_SECRET = "s".repeat(40);
const GOOD_ENV = {
  DATABASE_URL: "postgresql://oakportal:pw@127.0.0.1:5434/oakportal?schema=public",
  SESSION_SECRET,
  ENCRYPTION_KEY: "ab".repeat(32),
};

describe("validateEnv", () => {
  it("accepts a complete, valid environment", () => {
    expect(validateEnv({ ...GOOD_ENV })).toEqual({ ok: true });
  });

  it("accepts the optional settings when they are valid", () => {
    expect(
      validateEnv({
        ...GOOD_ENV,
        APP_SURFACE: "public",
        MAIL_MODE: "smtp",
        STORAGE_PATH: "./storage",
        APP_URL: "http://localhost:3100",
        COOKIE_SECURE: "false",
        SCHEDULER_ENABLED: "true",
      }),
    ).toEqual({ ok: true });
  });

  it("checks the Score LAN settings", () => {
    expect(validateEnv({ ...GOOD_ENV, SCORE_TRIGGER_ORIGINS: "https://10.9.8.7:8741, https://score.example.test", SCORE_CA_FILE: "/made/up/ca.crt" })).toEqual({ ok: true });
    for (const bad of ["http://10.9.8.7:8741", "https://10.9.8.7:8741/hooks/a", "10.9.8.7"]) {
      expect(() => validateEnv({ ...GOOD_ENV, SCORE_TRIGGER_ORIGINS: bad })).toThrow(/SCORE_TRIGGER_ORIGINS/);
    }
  });

  it("checks SCORE_PUBLIC_URL is an http or https address", () => {
    for (const good of ["https://10.1.1.199:8741", "http://score.example.test"]) expect(validateEnv({ ...GOOD_ENV, SCORE_PUBLIC_URL: good })).toEqual({ ok: true });
    for (const bad of ["javascript:alert(1)", "ftp://10.1.1.199", "10.1.1.199:8741", "not a url"]) {
      expect(() => validateEnv({ ...GOOD_ENV, SCORE_PUBLIC_URL: bad })).toThrow(/SCORE_PUBLIC_URL/);
    }
  });

  it("checks the Oakcloud import settings", () => {
    expect(validateEnv({ ...GOOD_ENV, OAKCLOUD_IMPORT_ENABLED: "false", OAKCLOUD_IMPORT_MAX_BYTES: "1048576" })).toEqual({ ok: true });
    expect(validateEnv({ ...GOOD_ENV, OAKCLOUD_IMPORT_MAX_BYTES: "" })).toEqual({ ok: true });
    expect(() => validateEnv({ ...GOOD_ENV, OAKCLOUD_IMPORT_ENABLED: "yes" })).toThrow("OAKCLOUD_IMPORT_ENABLED must be true or false");
    expect(() => validateEnv({ ...GOOD_ENV, OAKCLOUD_IMPORT_MAX_BYTES: "50GB" })).toThrow("OAKCLOUD_IMPORT_MAX_BYTES must be a whole number of bytes");
  });

  it("checks the ACRA sync pause", () => {
    expect(validateEnv({ ...GOOD_ENV, ACRA_SYNC_SLEEP_MS: "0" })).toEqual({ ok: true });
    expect(validateEnv({ ...GOOD_ENV, ACRA_SYNC_SLEEP_MS: "" })).toEqual({ ok: true });
    expect(() => validateEnv({ ...GOOD_ENV, ACRA_SYNC_SLEEP_MS: "soon" })).toThrow("ACRA_SYNC_SLEEP_MS must be a whole number of milliseconds");
    expect(() => validateEnv({ ...GOOD_ENV, ACRA_SYNC_SLEEP_MS: "-5" })).toThrow("ACRA_SYNC_SLEEP_MS");
    // The lock has no heartbeat during the pause, so a pause near the lock expiry is refused.
    expect(validateEnv({ ...GOOD_ENV, ACRA_SYNC_SLEEP_MS: "300000" })).toEqual({ ok: true });
    expect(() => validateEnv({ ...GOOD_ENV, ACRA_SYNC_SLEEP_MS: "300001" })).toThrow("at most 300000");
    expect(() => validateEnv({ ...GOOD_ENV, ACRA_SYNC_SLEEP_MS: "900000" })).toThrow("ACRA_SYNC_SLEEP_MS");
  });

  it("accepts OAK_CHROME as an optional path", () => {
    expect(validateEnv({ ...GOOD_ENV, OAK_CHROME: "/usr/bin/chromium" })).toEqual({ ok: true });
  });

  it("treats empty optional values as unset", () => {
    expect(validateEnv({ ...GOOD_ENV, APP_SURFACE: "", APP_URL: "", COOKIE_SECURE: "" })).toEqual({ ok: true });
  });

  it("lists every missing required variable", () => {
    let message = "";
    try {
      validateEnv({});
    } catch (err) {
      message = (err as Error).message;
    }
    expect(message).toContain("DATABASE_URL is not set");
    expect(message).toContain("SESSION_SECRET is not set");
    expect(message).toContain("ENCRYPTION_KEY is not set");
  });

  it("rejects a short or placeholder SESSION_SECRET", () => {
    expect(() => validateEnv({ ...GOOD_ENV, SESSION_SECRET: "short" })).toThrow("SESSION_SECRET must be at least 32");
    expect(() => validateEnv({ ...GOOD_ENV, SESSION_SECRET: "change-me-32-bytes-min" })).toThrow(
      "example placeholder",
    );
  });

  it("rejects ENCRYPTION_KEY that is not 64 hex characters", () => {
    expect(() => validateEnv({ ...GOOD_ENV, ENCRYPTION_KEY: "ab".repeat(31) })).toThrow("64 hex characters");
    expect(() => validateEnv({ ...GOOD_ENV, ENCRYPTION_KEY: "zz".repeat(32) })).toThrow("64 hex characters");
  });

  it("rejects an all-zeros ENCRYPTION_KEY (the .env.example value)", () => {
    expect(() => validateEnv({ ...GOOD_ENV, ENCRYPTION_KEY: "0".repeat(64) })).toThrow("must not be all zeros");
  });

  it("rejects a database URL pointing at Oakcloud", () => {
    expect(() => validateEnv({ ...GOOD_ENV, DATABASE_URL: "postgresql://u:p@127.0.0.1:5433/x" })).toThrow(
      "DATABASE_URL",
    );
  });

  it("rejects invalid enum and URL values", () => {
    expect(() => validateEnv({ ...GOOD_ENV, APP_SURFACE: "admin" })).toThrow("APP_SURFACE must be staff or public");
    expect(() => validateEnv({ ...GOOD_ENV, MAIL_MODE: "ftp" })).toThrow("MAIL_MODE must be outbox or smtp");
    expect(() => validateEnv({ ...GOOD_ENV, APP_URL: "not a url" })).toThrow("APP_URL must be a full URL");
    expect(() => validateEnv({ ...GOOD_ENV, COOKIE_SECURE: "yes" })).toThrow("COOKIE_SECURE must be true or false");
    expect(() => validateEnv({ ...GOOD_ENV, SCHEDULER_ENABLED: "maybe" })).toThrow(
      "SCHEDULER_ENABLED must be true or false",
    );
  });

  it("reports all problems together and never prints secret values", () => {
    let message = "";
    try {
      validateEnv({ ...GOOD_ENV, SESSION_SECRET: "tiny-secret-value", APP_SURFACE: "x" });
    } catch (err) {
      message = (err as Error).message;
    }
    expect(message).toContain("SESSION_SECRET");
    expect(message).toContain("APP_SURFACE");
    expect(message).not.toContain("tiny-secret-value");
    expect(message).not.toContain("pw@");
  });
});
