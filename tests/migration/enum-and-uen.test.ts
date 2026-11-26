import { describe, expect, it } from "vitest";
import { pickEnumValue } from "../../scripts/migration/migrate/transform/enum-value";
import { normalizeUen } from "../../scripts/migration/migrate/transform/normalize-uen";
import { migratedId } from "../../scripts/migration/migrate/transform/storage-id";

describe("enum values", () => {
  const allowed = new Set(["EMAIL_CHANNEL", "CALL"]);
  it("keeps values the target has and drops the rest", () => {
    expect(pickEnumValue("CALL", allowed)).toBe("CALL");
    expect(pickEnumValue("SMS", allowed)).toBeNull();
    expect(pickEnumValue(null, allowed)).toBeNull();
  });
});

describe("UEN normalisation", () => {
  it("removes spaces and dashes and upper-cases", () => {
    expect(normalizeUen(" 201912345k ")).toBe("201912345K");
    expect(normalizeUen("201-912 345K")).toBe("201912345K");
    expect(normalizeUen("  ")).toBeNull();
  });
});

describe("migrated ids", () => {
  it("are stable for the same workspace and source key, and differ across workspaces", () => {
    expect(migratedId("ws1", "file:a")).toBe(migratedId("ws1", "file:a"));
    expect(migratedId("ws1", "file:a")).not.toBe(migratedId("ws2", "file:a"));
    expect(migratedId("ws1", "file:a")).toMatch(/^mig[0-9a-f]{24}$/);
  });
});
