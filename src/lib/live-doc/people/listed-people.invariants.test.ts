import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { checkLiveJson } from "@/lib/live-doc/check-live-json";
import { findLiveChangeProblem } from "@/lib/live-doc/find-live-change-problem";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import type { LivePerson } from "@/lib/live-doc/live-state-schema";
import { renderLiveHtml } from "@/lib/live-doc/render-live-html";
import { linkSignMarks } from "@/lib/pdf/link-sign-marks";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { makeLiveExample } from "../../../../tests/helpers/make-live-example";
import { addListedPerson } from "./add-listed-person";
import { asksSamePerson } from "./asks-same-person";
import { dropListedPerson } from "./drop-listed-person";
import { madeLineWords } from "./made-line-words";
import { replacePerson } from "./replace-person";
import { toLivePerson } from "./to-live-person";

const line = (text: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text }] });
const doc = (...content: TiptapNode[]): TiptapNode => ({ type: "doc", content });
const sign: TiptapNode = { type: "oakSignature", attrs: { role: "{{officer.role}}", fields: ["signature"] } };
const people = (names: string[]) => names.map((name) => ({ name, role: "Role of " + name, idNumber: "S••••567D" }));
const EACH = [line("{{#each officers as officer}}"), line("I, {{officer.name}}, agree."), sign, line("{{/each}}")];
const make = (content: TiptapNode[], names: string[]) => makeLiveExample(doc(...content), { officers: people(names) });
const drop = (live: LiveDocument, key: string, made = live) => dropListedPerson(live, "officers", key, madeLineWords(made));
const person = (name: string): Omit<LivePerson, "key"> => ({ idKey: null, fields: { name: { value: name, source: "company" } } });
const text = (live: LiveDocument) => renderLiveHtml(live).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
const marks = (live: LiveDocument) => linkSignMarks(renderLiveHtml(live)).marks.map(({ mark }) => mark);
let next = 0;
const newId = () => "n" + ++next;

describe("a person of a list an {{#each}} wrote out", () => {
  it("who leaves takes their signature block along, and nobody else's", () => {
    const live = make([line("ZZ start"), ...EACH, line("ZZ end")], ["ZZ Tan", "ZZ Lim"]);
    const [, lim] = marks(live);
    const left = drop(live, "p1");
    expect(marks(left)).toEqual([lim]);
    expect(text(left)).toBe("ZZ start I, ZZ Lim, agree. " + "_".repeat(30) + " Role of ZZ Lim ZZ end");
    expect(checkLiveJson(JSON.parse(JSON.stringify({ contentJson: left.doc, liveState: left.state })))).toEqual(left);
  });

  it("who leaves leaves the words somebody typed on their line", () => {
    const made = make(EACH, ["ZZ Tan", "ZZ Lim"]);
    const typed = { ...made, doc: { ...made.doc, content: made.doc.content!.map((node, i) => (i === 0 ? { ...node, content: [...node.content!, { type: "text", text: " ZZ typed terms" }] } : node)) } };
    const left = text(drop(typed, "p1", made));
    expect(left).toContain("I, , agree. ZZ typed terms");
    expect(left).not.toContain("ZZ Tan");
  });

  it("who comes in gets no words somebody typed about another, nor a signature block put in by hand", () => {
    const made = make(EACH, ["ZZ Tan"]);
    const [first, own] = made.doc.content!;
    const byHand: TiptapNode = { type: "oakSignature", attrs: { role: "Witness", fields: ["signature"], id: "zz1", person: null } };
    const typed = { ...made, doc: { ...made.doc, content: [first!, line("ZZ typed terms"), byHand, own!] } };
    const added = addListedPerson(typed, "officers", person("ZZ New"), madeLineWords(made), newId)!;
    expect(text(added).split("ZZ typed terms")).toHaveLength(2);
    expect(marks(added).filter((mark) => mark.role === "Witness")).toHaveLength(1);
    expect(text(added)).toContain("I, ZZ New, agree.");
  });

  it("who comes in and goes again leaves the document as it was, wherever the list stands", () => {
    const names = fc.uniqueArray(fc.constantFrom("ZZ A", "ZZ B", "ZZ C"), { minLength: 1 });
    const bodies = fc.constantFrom(
      EACH,
      [EACH[0]!, EACH[1]!, line("of the company"), sign, EACH[3]!],
      [EACH[0]!, { type: "bulletList", content: [{ type: "listItem", content: [line("{{officer.name}}")] }] }, EACH[3]!],
      [EACH[0]!, sign, EACH[3]!],
    );
    fc.assert(fc.property(names, fc.array(bodies, { minLength: 1, maxLength: 3 }), fc.boolean(), (list, written, off) => {
      const content = written.flatMap((body) => [line("ZZ before"), ...body, line("ZZ after")]);
      const live = off ? make([line("ZZ"), { type: "oakSection", attrs: newSectionAttrs("a", "ZZ a", "off"), content }], list) : make(content, list);
      const added = addListedPerson(live, "officers", person("ZZ New"), madeLineWords(live), newId)!;
      expect(added).not.toBeNull();
      // Their lines are what the template would have written with them in the list from the start.
      const fresh = make(content, [...list, "ZZ New"]);
      const count = (one: LiveDocument) => text(one).split("ZZ New").length - 1;
      if (!off) {
        expect(count(added)).toBe(text(fresh).replaceAll("Role of ZZ New", "").split("ZZ New").length - 1);
        expect(marks(added)).toHaveLength(marks(fresh).length);
      }
      const back = drop(added, added.state.people.officers!.at(-1)!.key, live);
      // Their line that names nobody stays: nothing says it was theirs.
      if (!written.some((body) => body.some((node) => node.type === "paragraph" && JSON.stringify(node).includes("of the company")))) expect(back).toEqual(live);
      expect(back.state.people).toEqual(live.state.people);
    }), { numRuns: 300 });
  });
});

describe("another name for a listed person", () => {
  const name = { key: "name", person: { list: "repeat.directors", key: "officer:a" } };
  it("is asked about, unless only capitals or spaces differ or nothing is left of it", () => {
    expect(asksSamePerson(name, "ZZ Tan", "ZZ Lim")).toBe(true);
    expect(asksSamePerson(name, "", "ZZ Lim")).toBe(true);
    expect(asksSamePerson(name, "ZZ Tan", "zz  TAN ")).toBe(false);
    expect(asksSamePerson(name, "ZZ Tan", " ")).toBe(false);
    expect(asksSamePerson({ ...name, key: "role" }, "Director", "Chair")).toBe(false);
    expect(asksSamePerson({ key: "name", person: null }, "ZZ Tan", "ZZ Lim")).toBe(false);
  });

  it("makes them somebody else: no ID number, another key for signing; the server takes it, and nothing that keeps the number or goes back", () => {
    const section: TiptapNode = { type: "oakSection", attrs: { ...newSectionAttrs("a", "ZZ a", "on"), repeat: "directors" }, content: [line("{{director.name}} {{director.identificationNumber}}"), { ...sign, attrs: { role: "Director", fields: ["signature"] } }] };
    const row = { key: "officer:a", idKey: "officer:a", values: { "director.name": "ZZ Tan", "director.identificationNumber": "S••••567D" } };
    const live = makeLiveExample(doc(section), { "repeat.directors": [row] });
    live.state.people["repeat.directors"] = [toLivePerson(row, "company")];
    const [before] = marks(live);
    const other = { ...live, state: replacePerson(live.state, name.person, "zz1") };
    const [after] = marks(other);
    expect(text(other)).not.toContain("••••");
    expect(after!.key).not.toBe(before!.key);
    expect(after!.person!.key).toBe("other:zz1");
    const stored = (one: LiveDocument) => JSON.parse(JSON.stringify({ contentJson: one.doc, liveState: one.state })) as { contentJson: unknown; liveState: unknown };
    expect(checkLiveJson(stored(other))).toEqual(other);
    expect(findLiveChangeProblem(live, other)).toBeNull();
    // Never back to the person of the record, nor somebody else with the number they had.
    expect(findLiveChangeProblem(other, live)).toContain("not possible here");
    const forged = structuredClone(live);
    forged.state.people["repeat.directors"]![0]!.other = "zz1";
    expect(() => checkLiveJson(stored(forged))).toThrow("none of their ID numbers");
    // The same for a number typed for the person before.
    const typed = (one: LiveDocument) => {
      const next = structuredClone(one);
      next.state.people["repeat.directors"]![0]!.fields.identificationNumber = { value: "T••••999K", source: "person", idKey: "typed:a" };
      return next;
    };
    expect(findLiveChangeProblem(typed(live), typed(other))).toContain("not possible here");
  });
});
