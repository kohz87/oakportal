import { deepStrictEqual } from "node:assert";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { maskedId } from "@/lib/templates/masked-id";
import { isMaskedId } from "@/lib/templates/is-masked-id";
import { liveStates } from "../../../tests/helpers/live-doc-arbitraries";
import { DOCUMENT_VERSION_REASONS, documentVersionReasonSchema } from "./document-version-reason";
import { liveStateSchema, type LiveState } from "./live-state-schema";

// Round trips are compared with Node's deepStrictEqual: toStrictEqual reads .constructor, which is a key a field may have.
const overTheWire = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
const accepts = (value: unknown) => liveStateSchema.safeParse(overTheWire(value)).success;
const attrs = { id: "s1", title: "Appointment", use: "on" as const, rule: null, numbered: false, pageBreakBefore: false, repeat: null };
const node = { type: "oakSection" as const, attrs, content: [{ type: "paragraph" }] };
const field = { value: "Kopi Lane Holdings", type: "text" as const, label: "Company", options: [], source: "company" as const, sourceNote: null, idKey: null, at: "2026-12-22T01:02:03.000Z", byId: null };
const good: LiveState = {
  v: 1,
  fields: { "company.name": field },
  fieldOrder: ["company.name"],
  sections: { s1: { on: false, by: "person", parked: node, pattern: null } },
  sectionOrder: ["s1"],
  people: { directors: [{ key: "d1", idKey: "officer:d1", fields: { idNumber: { value: "S••••567D", source: "company" } } }] },
  removedPeople: {},
};

describe("live state", () => {
  it("every valid state parses, and what parses is stored back the same", () => {
    fc.assert(fc.property(liveStates, (state) => {
      const sent = overTheWire(state);
      deepStrictEqual(overTheWire(liveStateSchema.parse(sent)), sent);
    }), { numRuns: 200 });
  });

  it("changing any one key, dropping it or adding one is refused or comes back as sent, never silently repaired", () => {
    fc.assert(fc.property(liveStates, fc.constantFrom("v", "fields", "fieldOrder", "sections", "sectionOrder", "people", "removedPeople", "extra"), fc.option(fc.jsonValue(), { nil: undefined }), (state, key, value) => {
      const sent = overTheWire({ ...state, [key]: value });
      const result = liveStateSchema.safeParse(sent);
      if (result.success) deepStrictEqual(overTheWire(result.data), sent);
      if (value === undefined && key !== "extra") expect(result.success).toBe(false);
    }), { numRuns: 300 });
  });

  it("refuses an order that misses, repeats or invents a key", () => {
    expect(accepts(good)).toBe(true);
    for (const order of [[], ["s1", "s1"], ["s2"], ["toString"]]) expect(accepts({ ...good, sectionOrder: order })).toBe(false);
    expect(accepts({ ...good, fieldOrder: [] })).toBe(false);
  });

  it("never loses a section: off needs its parked text, on has none, and the parked copy is that section's own", () => {
    const withSection = (section: unknown) => accepts({ ...good, sections: { s1: section } });
    expect(withSection({ on: false, by: "person", parked: null, pattern: null })).toBe(false);
    expect(withSection({ on: true, by: "person", parked: node, pattern: null })).toBe(false);
    expect(withSection({ on: false, by: "person", parked: { ...node, attrs: { ...attrs, id: "s2" } }, pattern: null })).toBe(false);
  });

  it("a required section cannot be off", () => {
    const withSection = (section: unknown) => accepts({ ...good, sections: { s1: section } });
    expect(withSection({ on: false, by: "required", parked: node, pattern: null })).toBe(false);
    expect(withSection({ on: false, by: "person", parked: { ...node, attrs: { ...attrs, use: "required" } }, pattern: null })).toBe(false);
  });

  it("refuses a full ID number that has a record to be read again from, and keeps one typed by hand", () => {
    const withId = (value: string, source: string) => accepts({ ...good, people: { directors: [{ key: "d1", idKey: "officer:d1", fields: { idNumber: { value, source } } }] } });
    expect(withId("S1234567D", "company")).toBe(false);
    expect(withId("S••••567D", "company")).toBe(true);
    expect(withId("S1234567D", "person")).toBe(true);
    expect(accepts({ ...good, fields: { "company.name": { ...field, value: "S1234567D", idKey: "contact:c1" } } })).toBe(false);
  });

  it("lists a person once, here or removed", () => {
    const person = good.people.directors![0]!;
    expect(accepts({ ...good, people: { directors: [person, person] } })).toBe(false);
    expect(accepts({ ...good, removedPeople: { directors: [{ ...person, parked: {} }] } })).toBe(false);
    expect(accepts({ ...good, removedPeople: { shareholders: [{ ...person, parked: {} }] } })).toBe(true);
  });
});

describe("masked ID numbers", () => {
  it("everything maskedId writes is recognised, and a number without the dots never is", () => {
    const part = fc.stringMatching(/^[A-Z0-9]{0,4}$/);
    fc.assert(fc.property(part, part, (prefix, last4) => {
      const masked = maskedId(prefix, last4);
      if (masked !== null) expect(isMaskedId(masked)).toBe(true);
      expect(isMaskedId(prefix + last4)).toBe(false);
    }), { numRuns: 300 });
    expect(isMaskedId("S••••1234567D")).toBe(false);
  });
});

describe("document version reasons", () => {
  it("each parses and fits its column", () => {
    for (const reason of DOCUMENT_VERSION_REASONS) {
      expect(documentVersionReasonSchema.parse(reason)).toBe(reason);
      expect(reason.length).toBeLessThanOrEqual(40);
    }
  });
});
