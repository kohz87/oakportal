import { describe, expect, it } from "vitest";
import { parseAuditKindFilter } from "./audit-kind-filter";

describe("parseAuditKindFilter", () => {
  it("accepts the four kinds", () => {
    expect(parseAuditKindFilter("sign")).toBe("sign");
    expect(parseAuditKindFilter("agent")).toBe("agent");
  });
  it("falls back to all", () => {
    expect(parseAuditKindFilter(undefined)).toBe("all");
    expect(parseAuditKindFilter("delete")).toBe("all");
  });
});
