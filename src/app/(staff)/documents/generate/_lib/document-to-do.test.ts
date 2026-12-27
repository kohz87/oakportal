import { expect, it } from "vitest";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import { documentToDo } from "./document-to-do";
import { documentOpen } from "./document-open";
import type { OpenedCompany } from "./setup-types";

const state = { own: {}, masterValues: {} };
const at = { companyId: "a", templateId: "t1" };
const text = (value: string) => ({ type: "paragraph", content: value ? [{ type: "text", text: value }] : [] });
const heading = { type: "heading", attrs: { level: 3 }, content: [{ type: "text", text: "ZZ OPENING" }] };
const section = (id: string, ...content: object[]) => ({ type: "oakSection", attrs: { ...newSectionAttrs(id, "ZZ OPENING", "on"), numbered: true }, content });
const company = (sections: object[], problems: object[] = [], word = false) =>
  ({ specs: [], problems, documents: [{ templateId: "t1", specs: [], word, asks: [], live: { doc: { type: "doc", content: sections }, state: { fields: {}, fieldOrder: [], sections: Object.fromEntries(sections.map((one) => [(one as { attrs: { id: string } }).attrs.id, { on: true }])), sectionOrder: sections.map((one) => (one as { attrs: { id: string } }).attrs.id), people: {}, removedPeople: {} } } }] }) as unknown as OpenedCompany;

it("a document is complete only when nobody has to be chosen and every resolution says something", () => {
  expect(documentToDo(state, undefined, at)).toBeNull();
  expect(documentToDo(state, company([section("res-1", heading, text("That it be opened."))]), at)).toBe(0);
  expect(documentToDo(state, company([], [{ key: "secretaries", templateId: "t1", message: "Choose who to list under Secretary." }]), at)).toBe(1);
  expect(documentToDo(state, company([], [{ key: "secretaries", templateId: "t2", message: "Choose who to list under Secretary." }]), at)).toBe(0);
});

it("a resolution whose words were taken out is named, once, and one whose words stand in a later part is not", () => {
  expect(documentOpen(state, company([section("res-1", heading, text(" "))]), at)!.needs).toEqual(["Resolution “ZZ OPENING” has no wording."]);
  expect(documentOpen(state, company([section("res-1", heading), section("res-1-1", text("By each signer."))]), at)!.needs).toEqual([]);
  const told = "Resolution “ZZ OPENING” in ZZ cannot be printed. It has no wording yet.";
  expect(documentOpen(state, company([section("res-1", heading)], [{ templateId: "t1", message: told }]), at)!.needs).toEqual([told]);
});

it("a document that cannot be made says how much is wrong with it", () => {
  expect(documentToDo(state, { ...company([]), documents: [], problems: [{ templateId: "t1", message: "Its Word file is lost." }] } as unknown as OpenedCompany, at)).toBe(1);
  expect(documentToDo(state, { ...company([]), documents: [] } as unknown as OpenedCompany, at)).toBeNull();
});
