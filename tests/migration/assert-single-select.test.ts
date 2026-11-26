import { describe, expect, it } from "vitest";
import { assertSingleSelect } from "../../scripts/migration/migrate/source/assert-single-select";

describe("assertSingleSelect", () => {
  it("accepts a plain SELECT", () => {
    expect(() => assertSingleSelect('SELECT "id" FROM "Tenant" WHERE "id" = $1')).not.toThrow();
  });
  it("refuses anything that is not a SELECT", () => {
    expect(() => assertSingleSelect("DELETE FROM x")).toThrow(/only runs SELECT/);
    expect(() => assertSingleSelect("COMMIT")).toThrow(/only runs SELECT/);
  });
  it("refuses a second statement (N8)", () => {
    expect(() => assertSingleSelect("SELECT 1; COMMIT; DELETE FROM x")).toThrow(/semicolon/);
    expect(() => assertSingleSelect("SELECT 1;")).toThrow(/semicolon/);
  });
});
