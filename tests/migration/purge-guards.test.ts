import { describe, expect, it } from "vitest";
import { forceNotImportedAllowed } from "../../scripts/migration/repair/lib/force-not-imported-allowed";
import { isOakcloudTenantId } from "../../scripts/migration/repair/lib/is-oakcloud-tenant-id";

describe("the purge tool's override guards", () => {
  it("accepts a confirm id only in the shape of an Oakcloud tenant id", () => {
    expect(isOakcloudTenantId("3f2b8c1e-5d4a-4e7b-9a10-2c6d7e8f9a0b")).toBe(true);
    expect(isOakcloudTenantId("clx1abc2d0000kopilane0000000")).toBe(false);
    expect(isOakcloudTenantId("3f2b8c1e-5d4a-4e7b-9a10-2c6d7e8f9a0b ")).toBe(false);
    expect(isOakcloudTenantId("")).toBe(false);
  });

  it("allows --force-not-imported only in a test run on a _test database", () => {
    const url = "postgresql://user:pw@localhost:5432/oakportal_test?schema=public";
    expect(forceNotImportedAllowed({ NODE_ENV: "test", DATABASE_URL: url })).toBe(true);
    expect(forceNotImportedAllowed({ NODE_ENV: "test", DATABASE_URL: "postgresql://user:pw@localhost:5432/oakportal" })).toBe(false);
    expect(forceNotImportedAllowed({ NODE_ENV: "production", DATABASE_URL: url })).toBe(false);
    expect(forceNotImportedAllowed({ VITEST: "1", DATABASE_URL: url })).toBe(false);
    expect(forceNotImportedAllowed({ NODE_ENV: "test" })).toBe(false);
    expect(forceNotImportedAllowed({ NODE_ENV: "test", DATABASE_URL: "not a url" })).toBe(false);
  });
});
