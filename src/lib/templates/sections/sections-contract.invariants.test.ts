import { deepStrictEqual } from "node:assert";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { evaluateCondition } from "@/lib/templates/oak-doc/evaluate-condition";
import { rules, sectionedDocs, sectionNodes, wildText } from "../../../../tests/helpers/live-doc-arbitraries";
import { clauseVersionsSchema } from "./clause-versions-schema";
import { findJsonProblem } from "./find-json-problem";
import { fieldAttrsSchema, SECTION_REPEATS, sectionAttrsSchema, sectionRuleSchema, signatureAttrsSchema } from "./oak-node-schemas";
import { sectionedDocSchema, sectionNodeSchema } from "./sectioned-doc-schema";
import { TEMPLATE_VERSION_REASONS, templateVersionReasonSchema } from "./template-version-reason";

// Round trips are compared with Node's deepStrictEqual: toStrictEqual reads .constructor, which is a key a field may have.
const overTheWire = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
const attrs = { id: "s1", title: "Appointment", use: "on", rule: null, numbered: false, pageBreakBefore: false, repeat: null };
const paragraph = { type: "paragraph", content: [{ type: "text", text: "Text" }] };
const section = (id: string, content: unknown[] = [paragraph]) => ({ type: "oakSection", attrs: { ...attrs, id }, content });
const doc = (...content: unknown[]) => ({ type: "doc", content });
const accepts = (value: unknown) => sectionedDocSchema.safeParse(value).success;

describe("sectioned documents", () => {
  it("every valid document and section parses, and what parses is stored back the same", () => {
    fc.assert(fc.property(sectionedDocs, (value) => {
      const sent = overTheWire(value);
      deepStrictEqual(overTheWire(sectionedDocSchema.parse(sent)), sent);
    }), { numRuns: 300 });
    fc.assert(fc.property(sectionNodes, (value) => {
      const sent = overTheWire(value);
      deepStrictEqual(overTheWire(sectionNodeSchema.parse(sent)), sent);
    }), { numRuns: 200 });
  });

  it("whatever JSON arrives, it is refused or comes back unchanged, and nothing throws", () => {
    fc.assert(fc.property(fc.oneof(fc.jsonValue({ maxDepth: 5 }), fc.array(fc.jsonValue()).map((content) => ({ type: "doc", content }))), (value) => {
      const sent = overTheWire(value);
      const result = sectionedDocSchema.safeParse(sent);
      if (result.success) deepStrictEqual(overTheWire(result.data), sent);
    }), { numRuns: 500 });
  });

  it("a template from before sections stays valid", () => {
    expect(accepts(doc(paragraph))).toBe(true);
    expect(accepts({ type: "doc" })).toBe(true);
  });

  it("refuses a section inside a section or block, two sections with one id, and a document that is not one", () => {
    expect(accepts(doc(section("a"), section("b")))).toBe(true);
    expect(accepts(doc(section("a"), section("a")))).toBe(false);
    expect(accepts(doc(section("a", [section("b")])))).toBe(false);
    expect(accepts(doc({ type: "blockquote", content: [section("b")] }))).toBe(false);
    expect(accepts(section("a"))).toBe(false);
    expect(sectionNodeSchema.safeParse(doc(section("a"))).success).toBe(false);
  });

  it("refuses unknown attributes, a one-piece node that holds text, and an empty text node", () => {
    expect(accepts(doc({ type: "oakSection", attrs: { ...attrs, onclick: "x" }, content: [paragraph] }))).toBe(false);
    expect(accepts(doc({ type: "paragraph", content: [{ type: "oakField", attrs: { key: "company.name", person: null }, content: [paragraph] }] }))).toBe(false);
    expect(accepts(doc({ type: "paragraph", content: [{ type: "text", text: "" }] }))).toBe(false);
  });
});

describe("node attributes", () => {
  it("every rule parses back the same, and evaluateCondition decides it", () => {
    fc.assert(fc.property(rules, wildText, (rule, value) => {
      const parsed = sectionRuleSchema.parse(overTheWire(rule));
      expect(parsed).toStrictEqual(overTheWire(rule));
      const { field, op, ...rest } = parsed;
      const holds = evaluateCondition({ field, operator: op, ...rest }, { [field]: value });
      if (parsed.op !== "truthy") expect(holds).toBe((value === parsed.value) === (parsed.op === "equals"));
    }), { numRuns: 300 });
  });

  it("a section can repeat for each person of a list, contacts included, or for each resolution", () => {
    expect(SECTION_REPEATS).toEqual(["directors", "shareholders", "contacts", "resolutions", "signers", "authorisedRepresentatives", "officers"]);
    for (const repeat of SECTION_REPEATS) expect(accepts(doc({ ...section("a"), attrs: { ...attrs, repeat } }))).toBe(true);
  });

  it("refuses a compare without a value, a truthy rule with one, unknown uses and repeats, and doubled signature lines", () => {
    expect(sectionRuleSchema.safeParse({ field: "a", op: "equals" }).success).toBe(false);
    expect(sectionRuleSchema.safeParse({ field: "a", op: "truthy", value: "x" }).success).toBe(false);
    expect(sectionAttrsSchema.safeParse({ ...attrs, use: "sometimes" }).success).toBe(false);
    expect(sectionAttrsSchema.safeParse({ ...attrs, repeat: "cats" }).success).toBe(false);
    expect(fieldAttrsSchema.safeParse({ key: "__proto__", person: null }).success).toBe(false);
    expect(signatureAttrsSchema.safeParse({ role: "Director", fields: ["name", "name"] }).success).toBe(false);
    expect(signatureAttrsSchema.safeParse({ role: "Director", fields: [] }).success).toBe(false);
  });
});

describe("storable JSON", () => {
  it("accepts what JSON can carry, except characters Postgres refuses", () => {
    fc.assert(fc.property(fc.jsonValue({ stringUnit: "binary" }), (value) => {
      const written = JSON.stringify(value);
      // JSON.stringify writes a lone surrogate and a zero character as an escape; an ordinary backslash is written as two.
      const refused = /\\u(?:d[89a-f]|0000)/i.test(written.replace(/\\\\/g, "")) || /"__proto__":/.test(written);
      expect(findJsonProblem(value) !== null).toBe(refused);
    }), { numRuns: 500 });
  });

  it("refuses a key that would vanish, half an emoji, a zero character, and data JSON cannot carry", () => {
    expect(findJsonProblem(JSON.parse('{"__proto__":{"a":1}}'))).not.toBeNull();
    for (const bad of ["\ud83d", "a\u0000", NaN, Infinity, undefined, new Date(), () => 1, 1n]) expect(findJsonProblem({ a: [bad] })).not.toBeNull();
    expect(findJsonProblem({ a: "😀" })).toBeNull();
  });

  it("refuses very deep nesting without overflowing the stack", () => {
    let deep: unknown = "x";
    for (let i = 0; i < 200_000; i++) deep = [deep];
    expect(findJsonProblem(deep)).toBe("The document is nested too deeply.");
    expect(sectionedDocSchema.safeParse(deep).success).toBe(false);
  });
});

describe("version notes", () => {
  it("each reason parses, fits its column, and an unknown one is refused", () => {
    for (const reason of TEMPLATE_VERSION_REASONS) {
      expect(templateVersionReasonSchema.parse(reason)).toBe(reason);
      expect(reason.length).toBeLessThanOrEqual(40);
    }
    expect(templateVersionReasonSchema.safeParse("because").success).toBe(false);
  });

  it("clause versions name each clause once, by id", () => {
    const one = { partialId: "p1", name: "confidentiality", version: 3 };
    expect(clauseVersionsSchema.parse([one, { ...one, partialId: "p2" }])).toStrictEqual([one, { ...one, partialId: "p2" }]);
    expect(clauseVersionsSchema.safeParse([one, one]).success).toBe(false);
  });
});
