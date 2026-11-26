import { describe, expect, it } from "vitest";
import { assertSafeSourceUrl } from "../../scripts/migration/migrate/source/source-url-guard";

const url = (host: string, port: number, db: string) => "postgresql://reader:pw@" + host + ":" + port + "/" + db;

describe("assertSafeSourceUrl", () => {
  it("needs an explicit source URL", () => {
    expect(() => assertSafeSourceUrl(undefined, {})).toThrow(/SOURCE_DATABASE_URL is not set/);
  });

  it("refuses port 5433 and names containing oakcloud without the real-source switch", () => {
    expect(() => assertSafeSourceUrl(url("10.0.0.5", 5433, "app"), {})).toThrow(/Refused/);
    expect(() => assertSafeSourceUrl(url("db.example", 5432, "oakcloud_prod"), {})).toThrow(/Refused/);
    expect(() => assertSafeSourceUrl(url("oakcloud-postgres", 5432, "app"), {})).toThrow(/Refused/);
  });

  it("allows those only with MIGRATION_ALLOW_REAL_SOURCE=yes", () => {
    const env = { MIGRATION_ALLOW_REAL_SOURCE: "yes" };
    expect(() => assertSafeSourceUrl(url("10.0.0.5", 5433, "app"), env)).not.toThrow();
  });

  it("allows the made-up fixture on our container", () => {
    expect(() => assertSafeSourceUrl(url("127.0.0.1", 5434, "oakcloud_fixture"), {})).not.toThrow();
  });

  it("refuses a source that is the same database as the target", () => {
    const u = url("127.0.0.1", 5434, "oakportal");
    expect(() => assertSafeSourceUrl(u, { DATABASE_URL: u })).toThrow(/same database/);
  });

  it("never echoes the password in its message", () => {
    try {
      assertSafeSourceUrl("postgresql://reader:hunter2@10.0.0.5:5433/app", {});
    } catch (err) {
      expect((err as Error).message).not.toContain("hunter2");
    }
  });
});
