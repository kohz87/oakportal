import { describe, expect, it } from "vitest";
import { assertSafeSourceUrl } from "../../scripts/migration/migrate/source/source-url-guard";
import { sameDatabase } from "../../scripts/migration/migrate/source/same-database";

const url = (host: string, port: number, db: string) => "postgresql://reader:pw@" + host + ":" + port + "/" + db;
const FIXTURE = url("127.0.0.1", 5434, "oakcloud_fixture");

describe("assertSafeSourceUrl", () => {
  it("needs an explicit source URL", () => {
    expect(() => assertSafeSourceUrl(undefined, {})).toThrow(/SOURCE_DATABASE_URL is not set/);
  });

  it("refuses anything but the fixture: port 5433, names containing oakcloud and plain-looking hosts", () => {
    expect(() => assertSafeSourceUrl(url("10.0.0.5", 5433, "app"), {})).toThrow(/Refused|refused/);
    expect(() => assertSafeSourceUrl(url("db.example", 5432, "oakcloud_prod"), {})).toThrow(/refused/);
    expect(() => assertSafeSourceUrl(url("oakcloud-postgres", 5432, "app"), {})).toThrow(/refused/);
    expect(() => assertSafeSourceUrl(url("db.example", 5432, "app"), {})).toThrow(/refused/);
    expect(() => assertSafeSourceUrl(url("127.0.0.1", 5434, "app"), {})).toThrow(/refused/);
    expect(() => assertSafeSourceUrl(url("db.example", 5434, "oakcloud_fixture"), {})).toThrow(/refused/);
  });

  it("has no override: MIGRATION_ALLOW_REAL_SOURCE=yes changes nothing", () => {
    const env = { MIGRATION_ALLOW_REAL_SOURCE: "yes" };
    expect(() => assertSafeSourceUrl(url("10.0.0.5", 5433, "app"), env)).toThrow(/refused/);
    expect(() => assertSafeSourceUrl(url("db.example", 5432, "oakcloud_prod"), env)).toThrow(/refused/);
  });

  it("allows the made-up fixture on our container and returns the checked values", () => {
    const config = assertSafeSourceUrl(FIXTURE, {});
    expect(config).toEqual({ host: "127.0.0.1", port: 5434, database: "oakcloud_fixture", user: "reader", password: "pw" });
  });

  it("refuses a source that is the same database as the target", () => {
    expect(() => assertSafeSourceUrl(FIXTURE, { DATABASE_URL: FIXTURE })).toThrow(/same database/);
    expect(() => assertSafeSourceUrl(FIXTURE, { DATABASE_URL: url("localhost", 5434, "oakcloud_fixture") })).toThrow(/same database/);
  });

  it("never echoes the password in its message", () => {
    try {
      assertSafeSourceUrl("postgresql://reader:hunter2@10.0.0.5:5433/app", {});
    } catch (err) {
      expect((err as Error).message).not.toContain("hunter2");
    }
  });
});

describe("assertSafeSourceUrl bypasses (B2)", () => {
  it("refuses a port or host given as a query parameter", () => {
    expect(() => assertSafeSourceUrl(FIXTURE + "?port=5433&host=10.9.9.9", {})).toThrow(/query parameter "port"/);
    expect(() => assertSafeSourceUrl(FIXTURE + "?host=oakcloud-db", {})).toThrow(/query parameter "host"/);
  });

  it.each(["hostaddr", "dbname", "options", "service", "user", "password"])("refuses the query parameter %s", (name) => {
    expect(() => assertSafeSourceUrl(FIXTURE + "?" + name + "=x", {})).toThrow(/not allowed/);
  });

  it("refuses a repeated parameter and an unknown sslmode", () => {
    expect(() => assertSafeSourceUrl(FIXTURE + "?sslmode=disable&sslmode=require", {})).toThrow(/repeats/);
    expect(() => assertSafeSourceUrl(FIXTURE + "?sslmode=allow", {})).toThrow(/sslmode/);
  });

  it("carries sslmode and application_name into the config", () => {
    const config = assertSafeSourceUrl(FIXTURE + "?sslmode=require&application_name=migrate", {});
    expect(config.ssl).toBe(true);
    expect(config.application_name).toBe("migrate");
  });

  it("skips certificate checks only for an explicit sslmode=no-verify", () => {
    expect(assertSafeSourceUrl(FIXTURE + "?sslmode=no-verify", {}).ssl).toEqual({ rejectUnauthorized: false });
  });

  it("refuses a URL with no port, alone and with PGPORT=5433", () => {
    expect(() => assertSafeSourceUrl("postgresql://oakcloud@127.0.0.1/", {})).toThrow(/port explicitly/);
    expect(() => assertSafeSourceUrl("postgresql://oakcloud@127.0.0.1/", { PGPORT: "5433" })).toThrow(/PGPORT/);
  });

  it("refuses a URL with no host, database or user", () => {
    expect(() => assertSafeSourceUrl("postgresql://u:p@:5434/oakcloud_fixture", {})).toThrow(/valid URL|host/);
    expect(() => assertSafeSourceUrl("postgresql://u:p@127.0.0.1:5434", {})).toThrow(/database/);
    expect(() => assertSafeSourceUrl("postgresql://127.0.0.1:5434/oakcloud_fixture", {})).toThrow(/user/);
  });

  it.each(["PGHOST", "PGHOSTADDR", "PGPORT", "PGDATABASE", "PGSERVICE", "PGSERVICEFILE"])("refuses %s in the environment", (name) => {
    expect(() => assertSafeSourceUrl(FIXTURE, { [name]: "x" })).toThrow(new RegExp(name));
  });

  it("decodes the host before checking it, so %6fakcloud-db is seen as oakcloud-db", () => {
    expect(() => assertSafeSourceUrl("postgresql://u:p@%6fakcloud-db:5432/app", {})).toThrow(/refused/);
  });

  it("refuses a socket path or double-encoded host name", () => {
    expect(() => assertSafeSourceUrl("postgresql://u:p@%2Fvar%2Frun%2Fpostgresql:5432/app", {})).toThrow(/host name/);
    expect(() => assertSafeSourceUrl("postgresql://u:p@%256fakcloud-db:5432/app", {})).toThrow(/host name/);
  });

  it("does not treat a fixture-looking URL with a changed port as the fixture", () => {
    expect(() => assertSafeSourceUrl(url("127.0.0.1", 5433, "oakcloud_fixture"), {})).toThrow(/refused/);
  });
});

describe("sameDatabase", () => {
  const a = { host: "127.0.0.1", port: 5434, database: "x", user: "u" };
  it("compares host, port and database", () => {
    expect(sameDatabase(a, { ...a, user: "other" })).toBe(true);
    expect(sameDatabase(a, { ...a, host: "localhost" })).toBe(true);
    expect(sameDatabase(a, { ...a, port: 5433 })).toBe(false);
    expect(sameDatabase(a, { ...a, database: "y" })).toBe(false);
    expect(sameDatabase(a, { ...a, host: "db.example" })).toBe(false);
  });
});
