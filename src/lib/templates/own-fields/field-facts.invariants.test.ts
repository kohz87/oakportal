import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { PLACEHOLDER_CATALOGUE } from "@/lib/templates/placeholder-catalogue";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { fieldFacts } from "./field-facts";
import { fieldUses } from "./field-uses";
import type { TemplateField } from "./template-fields";

const line = (text: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text }] });

describe("the card beside a field", () => {
  it("says of every field of the records that it fills in by itself, and of one that is asked whether it may stay blank", () => {
    for (const { key } of PLACEHOLDER_CATALOGUE) expect(fieldFacts({ key, uses: 1 }).needed, key).toBe("Nothing to fill in");
    fc.assert(
      fc.property(fc.boolean(), fc.nat(30), (optional, uses) => {
        const field: TemplateField = { key: "custom.zzAmount", label: "ZZ amount", type: "text", ...(optional ? { optional: true as const } : {}) };
        expect(fieldFacts({ key: field.key, name: field.label, field, uses })).toEqual({ source: "Asked in each document", needed: optional ? "May stay blank" : "Has to be filled in", used: "Used in " + uses + (uses === 1 ? " place" : " places") });
      }),
    );
  });

  // Regression: these said that there is nothing to fill in, and then a document asked for them.
  it("promises nothing of a detail its record may not have", () => {
    for (const key of ["officer.name", "agreement.effectiveDate"]) expect(fieldFacts({ key, uses: 1 }).needed, key).toBe("Filled in when the record has it");
    expect(fieldFacts({ key: "officer.name", each: "each officer", uses: 1 }).needed).toBe("Nothing to fill in");
  });

  it("names whom a place is repeated for, and a field nobody knows", () => {
    expect(fieldFacts({ key: "director.name", each: "each director", uses: 2 }).source).toBe("Filled in for each director");
    expect(fieldFacts({ key: "item.zz", each: "each director", field: { key: "item.zz", label: "ZZ", type: "text" }, uses: 1 }).source).toBe("Asked for each director");
    expect(fieldFacts({ key: "company.zzNothing", uses: 1 }).source).toBe("Not a known field");
  });

  it("counts every place, in the text, in who signs, and in each section of the library as often as it stands there", () => {
    fc.assert(
      fc.property(fc.nat(5), fc.nat(5), fc.nat(3), fc.boolean(), (here, there, links, signs) => {
        const words = new Map([["Zz_Terms", { type: "doc", content: [line("ZZ " + "{{zzWord}} ".repeat(there))] }]]);
        const section: TiptapNode = { type: "oakSection", attrs: { id: "a" }, content: [line("ZZ {{zzOther}} " + "{{zzWord}}".repeat(here)), ...Array.from({ length: links }, () => line("{{> Zz_Terms}}")), ...(signs ? [{ type: "oakSignature", attrs: { role: "{{zzWord}}" } }] : [])] };
        expect(fieldUses({ type: "doc", content: [section] }, words, "zzWord")).toBe(here + links * there + (signs ? 1 : 0));
      }),
    );
  });
});
