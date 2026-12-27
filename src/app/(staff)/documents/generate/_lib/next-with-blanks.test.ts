import { expect, it } from "vitest";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { nextWithBlanks } from "./next-with-blanks";
import type { OpenedCompany } from "./setup-types";

// A document of one field, answered or not.
const live = (value: string) => ({ doc: { type: "doc", content: [{ type: "paragraph", content: [{ type: "oakField", attrs: { key: "zz" } }] }] }, state: { fields: { zz: { value, label: "ZZ" } }, fieldOrder: ["zz"], sections: {}, sectionOrder: [], people: {}, removedPeople: {} } }) as unknown as LiveDocument;
const company = (...values: string[]) => ({ documents: values.map((value, i) => ({ templateId: "t" + (i + 1), specs: [], live: live(value) })), specs: [], problems: [] }) as unknown as OpenedCompany;
const state = { companyIds: ["a", "b"], templateIds: ["t1", "t2", "t3"], own: {}, masterValues: {} };

it("Next blank goes to the company's next document with one, round to its first, and then to the next company", () => {
  const at = { companyId: "a", templateId: "t2" };
  expect(nextWithBlanks(state, { a: company("", "", ""), b: company("", "", "") }, at)).toEqual({ companyId: "a", templateId: "t3" });
  expect(nextWithBlanks(state, { a: company("", "", "x"), b: company("", "", "") }, at)).toEqual({ companyId: "a", templateId: "t1" });
  expect(nextWithBlanks(state, { a: company("x", "", "x"), b: company("x", "", "") }, at)).toEqual({ companyId: "b", templateId: "t2" });
});

it("a document that has no blank but needs somebody chosen counts too", () => {
  const needing = { ...company("x", "x", "x"), problems: [{ key: "secretaries", templateId: "t3", message: "Choose who to list under Secretary." }] } as unknown as OpenedCompany;
  expect(nextWithBlanks(state, { a: needing, b: company("x", "x", "x") }, { companyId: "a", templateId: "t1" })).toEqual({ companyId: "a", templateId: "t3" });
});

it("a company nobody opened counts, the document itself does not, and none is left when all are filled in", () => {
  const at = { companyId: "b", templateId: "t1" };
  expect(nextWithBlanks(state, { b: company("", "x", "x") }, at)).toEqual({ companyId: "a", templateId: "t1" });
  expect(nextWithBlanks(state, { a: company("x", "x", "x"), b: company("", "x", "x") }, at)).toBeNull();
});
