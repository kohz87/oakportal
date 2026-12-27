import fc from "fast-check";
import { expect, it } from "vitest";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { makeLiveExample } from "../../../../../../tests/helpers/make-live-example";
import { setLiveValues } from "../../_live/_lib/set-live-values";
import { typedValue } from "../../_live/_lib/typed-value";
import { documentOpen } from "./document-open";
import { documentPlaceOf } from "./document-place-of";
import { documentState } from "./document-state";
import { setupBlockers } from "./setup-blockers";
import type { OpenedCompany } from "./setup-types";

const line = (text: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text }] });
const section = (id: string, repeat: "directors" | null, ...content: TiptapNode[]): TiptapNode => ({ type: "oakSection", attrs: { ...newSectionAttrs(id, "ZZ " + id, "required"), repeat }, content });
const example = (text: string) =>
  makeLiveExample({ type: "doc", content: [section("top", null, line(text), line("{{company.name}} {{company.uen}} {{bank}}")), section("each", "directors", line("I, {{director.name}} of {{director.address}}"))] }, { company: { name: "ZZ Kopi", uen: "ZZ1" }, bank: "ZZ Bank", "repeat.directors": [{ key: "officer:a", idKey: null, fromContacts: false, values: { "director.name": "ZZ Tan", "director.address": "1 ZZ Road" } }] });
const at = { companyId: "c", templateId: "t" };
const state = { companyIds: ["c"], templateIds: ["t"], versions: {}, own: {}, masterValues: {} };
const names = { company: () => "ZZ Kopi", template: () => "ZZ Letter" };
const open = (live: ReturnType<typeof example>) => ({ specs: [], problems: [], versions: {}, agreements: {}, lists: [{ section: "repeat.directors", label: "Directors" }], documents: [{ ...at, specs: [], asks: [], live, word: false, lost: false }] }) as unknown as OpenedCompany;

// Join review, 28 Dec 2026: a code in the UEN was red in its box, while the tab said "Complete" and Generate went on.
it("whatever box holds a code, the bar, the tab and the overview say it and lead to its place", () => {
  const live = example("ZZ words");
  const [person] = live.state.people["repeat.directors"]!;
  const boxes = [["company.uen", null], ["company.name", null], ["bank", null], ...Object.keys(person!.fields).map((key) => [key, { list: "repeat.directors", key: person!.key }] as const)] as const;
  fc.assert(
    fc.property(fc.constantFrom(...boxes), fc.constantFrom("{{> zz-bank}}", "ZZ {{> zz-bank}} words", "[missing section: zz-bank]"), ([key, who], code) => {
      const company = open({ doc: live.doc, state: setLiveValues(live.state, { [key]: typedValue(code) }, who, "me") });
      const [stop] = setupBlockers(state, { c: company }, names);
      expect(stop?.text).toContain("would print as it stands");
      expect(stop?.to?.key).toContain(who ? "repeat.directors" : key);
      const is = documentState({ state, company, at, view: "seen" });
      expect(is.kind).toBe("todo");
      expect(documentPlaceOf(state, company, at, is)).toEqual(stop!.to);
    }),
  );
  expect(setupBlockers(state, { c: open(live) }, names)).toEqual([]);
});

it("a code written in the text itself is still to settle, as it is in the draft, and stops nothing", () => {
  const company = open(example("ZZ words"));
  expect(documentOpen(state, company, at)!.needs).toEqual([]);
  const [one] = company.documents;
  const doc = JSON.parse(JSON.stringify(one!.live.doc).replace("ZZ words", "ZZ {{> zz-bank}}")) as typeof one.live.doc;
  const written = { ...company, documents: [{ ...one!, live: { ...one!.live, doc } }] };
  expect(documentOpen(state, written, at)!.needs.join()).toContain("would print as it stands");
  expect(setupBlockers(state, { c: written }, names)).toEqual([]);
});

// Regression, 28 Dec 2026: the section of a question was switched off, its box went, and Generate stayed off for the answer in it.
it("an answer stops the batch only while its section is on, and is checked again when it comes on", () => {
  const written = (isOn: boolean, code: string) =>
    makeLiveExample({ type: "doc", content: [section("top", null, line("ZZ words {{bank}}")), { ...section("more", null, line("ZZ {{note}} {{company.uen}}")), attrs: { ...newSectionAttrs("more", "ZZ more", "on") } }, { ...section("each", "directors", line("I, {{director.name}}")), attrs: { ...newSectionAttrs("each", "ZZ each", "on"), repeat: "directors" } }] }, { company: { name: "ZZ Kopi", uen: code }, note: code, bank: "ZZ Bank", "repeat.directors": [{ key: "officer:a", idKey: null, fromContacts: false, values: { "director.name": code } }] }, { ticks: { more: isOn, each: isOn } });
  fc.assert(
    fc.property(fc.boolean(), fc.constantFrom("{{> zz-bank}}", "ZZ [missing section: zz-bank]"), (isOn, code) => {
      const company = open(written(isOn, code));
      expect(setupBlockers(state, { c: company }, names).map(({ to }) => to!.key!.split("\n")[0]).sort()).toEqual(isOn ? ["company.uen", "note", "repeat.directors"] : []);
      expect(documentState({ state, company, at, view: "seen" }).kind).toBe(isOn ? "todo" : "done");
    }),
  );
});
