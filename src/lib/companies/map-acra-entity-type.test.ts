import { describe, expect, it } from "vitest";
import { mapAcraEntityType } from "./map-acra-entity-type";

describe("mapAcraEntityType", () => {
  it.each([
    ["PRIVATE COMPANY LIMITED BY SHARES", "PRIVATE_LIMITED"],
    ["EXEMPT PRIVATE COMPANY LIMITED BY SHARES", "EXEMPTED_PRIVATE_LIMITED"],
    ["PUBLIC COMPANY LIMITED BY SHARES", "PUBLIC_LIMITED"],
    ["PUBLIC COMPANY LIMITED BY GUARANTEE", "PUBLIC_COMPANY_LIMITED_BY_GUARANTEE"],
    ["SOLE PROPRIETORSHIP", "SOLE_PROPRIETORSHIP"],
    ["LIMITED LIABILITY PARTNERSHIP", "LIMITED_LIABILITY_PARTNERSHIP"],
    ["LIMITED PARTNERSHIP", "LIMITED_PARTNERSHIP"],
    ["PARTNERSHIP", "PARTNERSHIP"],
    ["FOREIGN COMPANY", "FOREIGN_COMPANY"],
    ["VARIABLE CAPITAL COMPANY", "VARIABLE_CAPITAL_COMPANY"],
  ])("maps %s", (raw, expected) => {
    expect(mapAcraEntityType(raw)).toBe(expected);
  });

  it("maps the text the ACRA sync stores (entity type plus company type description)", () => {
    expect(mapAcraEntityType("Local Company", "Private Company Limited By Shares")).toBe("PRIVATE_LIMITED");
    expect(mapAcraEntityType("Local Company", "Exempt Private Company Limited By Shares")).toBe("EXEMPTED_PRIVATE_LIMITED");
    expect(mapAcraEntityType("Local Company", "Public Company Limited By Guarantee")).toBe("PUBLIC_COMPANY_LIMITED_BY_GUARANTEE");
    expect(mapAcraEntityType("Foreign Company", "Foreign Company")).toBe("FOREIGN_COMPANY");
    expect(mapAcraEntityType("Local Company")).toBe("PRIVATE_LIMITED");
    expect(mapAcraEntityType("Limited Liability Partnership")).toBe("LIMITED_LIABILITY_PARTNERSHIP");
    expect(mapAcraEntityType("Sole Proprietorship")).toBe("SOLE_PROPRIETORSHIP");
    expect(mapAcraEntityType("Partnership")).toBe("PARTNERSHIP");
  });

  it("falls back to OTHER for unknown text", () => {
    expect(mapAcraEntityType("ENTITY TYPE NOT LISTED")).toBe("OTHER");
    expect(mapAcraEntityType("")).toBe("OTHER");
  });
});
