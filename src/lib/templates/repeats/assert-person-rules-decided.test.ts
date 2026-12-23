import { describe, expect, it } from "vitest";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import { assertPersonRulesDecided } from "./assert-person-rules-decided";

const section = (field: string): SectionAttrs => ({ ...newSectionAttrs("s1", "ZZ", "on"), repeat: "shareholders", rule: { field, op: "truthy" } });
const check = (field: string, ...people: Record<string, string>[]) => () => assertPersonRulesDecided([section(field)], () => people.map((values, index) => ({ key: String(index), values })));

describe("a rule per person about a detail", () => {
  it("refuses the document when it is not known of one of them, as filling a Word file does", () => {
    expect(check("shareholder.address", { "shareholder.address": "1 ZZ Lane" }, {})).toThrow("This template has conditions on fields Oakportal has no data for yet: shareholder.address.");
  });

  it("is decided when it is empty, when nobody is listed, and for a question about each person or a field of the document", () => {
    expect(check("shareholder.address", { "shareholder.address": "" })).not.toThrow();
    expect(check("shareholder.address")).not.toThrow();
    expect(check("item.shares", {})).not.toThrow();
    expect(check("company.name", {})).not.toThrow();
  });
});
