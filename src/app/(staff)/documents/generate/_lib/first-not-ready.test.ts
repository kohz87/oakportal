import { describe, expect, it } from "vitest";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { firstNotReady } from "./first-not-ready";
import type { OpenedCompany } from "./setup-types";

const live = (value: string) =>
  ({
    doc: { type: "doc", content: [{ type: "oakSection", attrs: { id: "open" }, content: [{ type: "paragraph", content: [{ type: "oakField", attrs: { key: "zz.name", person: null } }] }] }] },
    state: { v: 1, fields: { "zz.name": { value, type: "text", label: "ZZ", options: [], source: "person", sourceNote: null, idKey: null, at: "2026-12-23T00:00:00Z", byId: null } }, fieldOrder: ["zz.name"], sections: { open: { on: true, by: "default", parked: null, pattern: null } }, sectionOrder: ["open"], people: {}, removedPeople: {} },
  }) as unknown as LiveDocument;
const company = (documents: Record<string, string>) => ({ documents: Object.entries(documents).map(([templateId, value]) => ({ templateId, live: live(value) })) }) as unknown as OpenedCompany;
const batch = { companyIds: ["c1", "c2"], templateIds: ["t1", "t2"] };

describe("firstNotReady", () => {
  it("finds the first blank in the order of the batch, then a document that was not read or cannot be made, and nothing when all is filled in", () => {
    const full = company({ t1: "ZZ", t2: "ZZ" });
    expect(firstNotReady(batch, { c1: full, c2: full })).toBeNull();
    expect(firstNotReady(batch, { c1: company({ t1: "ZZ", t2: "" }), c2: company({ t1: "", t2: "" }) })).toEqual({ at: { companyId: "c1", templateId: "t2" }, made: true });
    expect(firstNotReady(batch, { c1: full, c2: company({ t2: "ZZ" }) })).toEqual({ at: { companyId: "c2", templateId: "t1" }, made: false });
    expect(firstNotReady(batch, { c1: full })).toEqual({ at: { companyId: "c2", templateId: "t1" }, made: false });
  });
});
