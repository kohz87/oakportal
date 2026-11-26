import { afterEach, describe, expect, it, vi } from "vitest";
import { assertOakportalDatabaseUrl } from "./assert-oakportal-db";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("assertOakportalDatabaseUrl", () => {
  it("rejects a missing or blank URL", () => {
    expect(() => assertOakportalDatabaseUrl(undefined)).toThrow("DATABASE_URL is not set");
    expect(() => assertOakportalDatabaseUrl("")).toThrow("DATABASE_URL is not set");
    expect(() => assertOakportalDatabaseUrl("   ")).toThrow("DATABASE_URL is not set");
  });

  it("uses the label in messages", () => {
    expect(() => assertOakportalDatabaseUrl(undefined, "TEST_DATABASE_URL")).toThrow("TEST_DATABASE_URL is not set");
  });

  it("rejects port 5433 (Oakcloud), even when it is in the allow list", () => {
    vi.stubEnv("OAKPORTAL_DB_PORTS", "5433,5434");
    expect(() => assertOakportalDatabaseUrl("postgresql://u:p@127.0.0.1:5433/x")).toThrow("5433");
  });

  it("rejects database names containing oakcloud", () => {
    expect(() => assertOakportalDatabaseUrl("postgresql://u:p@127.0.0.1:5434/oakcloud_stage3_test")).toThrow(
      "Oakcloud",
    );
    expect(() => assertOakportalDatabaseUrl("postgresql://u:p@127.0.0.1:5434/OakCloud")).toThrow("Oakcloud");
  });

  it("rejects host names containing oakcloud", () => {
    expect(() => assertOakportalDatabaseUrl("postgresql://u:p@oakcloud-db.internal:5434/oakportal")).toThrow(
      "Oakcloud",
    );
  });

  it("rejects ports outside the allow list, including the default 5432", () => {
    expect(() => assertOakportalDatabaseUrl("postgresql://u:p@localhost:5432/oakportal")).toThrow(
      "not in OAKPORTAL_DB_PORTS",
    );
    expect(() => assertOakportalDatabaseUrl("postgresql://u:p@localhost/oakportal")).toThrow(
      "not in OAKPORTAL_DB_PORTS",
    );
  });

  it("accepts 5434 by default", () => {
    vi.stubEnv("OAKPORTAL_DB_PORTS", undefined as unknown as string);
    expect(() => assertOakportalDatabaseUrl("postgresql://u:p@127.0.0.1:5434/oakportal?schema=public")).not.toThrow();
  });

  it("accepts any port listed in OAKPORTAL_DB_PORTS", () => {
    vi.stubEnv("OAKPORTAL_DB_PORTS", "5434, 5435");
    expect(() => assertOakportalDatabaseUrl("postgresql://u:p@localhost:5435/oakportal_test")).not.toThrow();
  });

  it("rejects malformed URLs and other schemes", () => {
    expect(() => assertOakportalDatabaseUrl("not a url")).toThrow("is not a valid URL");
    expect(() => assertOakportalDatabaseUrl("mysql://u:p@localhost:5434/oakportal")).toThrow("postgresql://");
  });

  it("never includes the password in the message", () => {
    try {
      assertOakportalDatabaseUrl("postgresql://u:hunter2-secret@localhost:5432/oakportal");
      throw new Error("expected a throw");
    } catch (err) {
      expect((err as Error).message).not.toContain("hunter2-secret");
    }
  });
});
