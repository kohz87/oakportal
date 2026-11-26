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

  it("rejects ports outside the allow list", () => {
    expect(() => assertOakportalDatabaseUrl("postgresql://u:p@localhost:5432/oakportal")).toThrow(
      "not in OAKPORTAL_DB_PORTS",
    );
  });

  it("rejects a URL that leaves the port out (pg would take PGPORT)", () => {
    expect(() => assertOakportalDatabaseUrl("postgresql://u:p@localhost/oakportal")).toThrow("port explicitly");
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

describe("assertOakportalDatabaseUrl bypasses (B2)", () => {
  const base = "postgresql://u:p@127.0.0.1:5434/oakportal";
  const none = {};

  it("returns the checked values for pg", () => {
    expect(assertOakportalDatabaseUrl(base + "?schema=public", "DATABASE_URL", none)).toEqual({
      host: "127.0.0.1",
      port: 5434,
      database: "oakportal",
      user: "u",
      password: "p",
    });
  });

  it("refuses a port or host given as a query parameter", () => {
    expect(() => assertOakportalDatabaseUrl(base + "?port=5433", "DATABASE_URL", none)).toThrow(/query parameter "port"/);
    expect(() => assertOakportalDatabaseUrl(base + "?host=oakcloud-db", "DATABASE_URL", none)).toThrow(/query parameter "host"/);
    expect(() => assertOakportalDatabaseUrl(base + "?host=10.9.9.9&port=5433", "DATABASE_URL", none)).toThrow(/not allowed/);
  });

  it.each(["hostaddr", "dbname", "options", "service"])("refuses the query parameter %s", (name) => {
    expect(() => assertOakportalDatabaseUrl(base + "?" + name + "=x", "DATABASE_URL", none)).toThrow(/not allowed/);
  });

  it("refuses a URL with no port even when PGPORT=5433 would be used", () => {
    expect(() => assertOakportalDatabaseUrl("postgresql://oakportal@127.0.0.1/oakportal", "DATABASE_URL", { PGPORT: "5433" })).toThrow(
      /PGPORT/,
    );
    expect(() => assertOakportalDatabaseUrl("postgresql://oakportal@127.0.0.1/oakportal", "DATABASE_URL", none)).toThrow(
      "port explicitly",
    );
  });

  it.each(["PGHOST", "PGPORT", "PGDATABASE", "PGSERVICE"])("refuses %s in the environment", (name) => {
    expect(() => assertOakportalDatabaseUrl(base, "DATABASE_URL", { [name]: "x" })).toThrow(new RegExp(name));
  });

  it("reads PG* variables from process.env by default", () => {
    vi.stubEnv("PGHOST", "10.9.9.9");
    expect(() => assertOakportalDatabaseUrl(base)).toThrow(/PGHOST/);
  });

  it("decodes the host before checking it, so %6fakcloud-db is seen as oakcloud-db", () => {
    expect(() => assertOakportalDatabaseUrl("postgresql://u:p@%6fakcloud-db:5434/oakportal", "DATABASE_URL", none)).toThrow(/Oakcloud/);
  });

  it("refuses a socket path or double-encoded host name", () => {
    expect(() => assertOakportalDatabaseUrl("postgresql://u:p@%2Fvar%2Frun:5434/oakportal", "DATABASE_URL", none)).toThrow(/host name/);
    expect(() => assertOakportalDatabaseUrl("postgresql://u:p@%256fakcloud-db:5434/oakportal", "DATABASE_URL", none)).toThrow(/host name/);
  });
});
