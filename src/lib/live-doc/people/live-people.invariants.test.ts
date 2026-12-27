import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { findLiveChangeProblem } from "@/lib/live-doc/find-live-change-problem";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { liveStateSchema, type LivePerson, type LiveState } from "@/lib/live-doc/live-state-schema";
import { setField } from "@/lib/live-doc/set-field";
import { toggleSection } from "@/lib/live-doc/toggle-section";
import { tokenNodes } from "@/lib/live-doc/token-nodes";
import { listCopies } from "@/lib/templates/repeats/list-copies";
import { toRepeatRows } from "@/lib/templates/repeats/to-repeat-rows";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import { sectionedDocSchema, type SectionNode } from "@/lib/templates/sections/sectioned-doc-schema";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { addPerson } from "./add-person";
import { arrangePeople } from "./arrange-people";
import { copyOwner } from "./copy-owner";
import { liveListName } from "./live-list-name";
import { livePersonRow } from "./live-person-row";
import { peopleOrder } from "./people-order";
import { personCopyId } from "./person-copy-id";
import { removePerson } from "./remove-person";
import { startPeople } from "./start-people";
import { toLivePerson } from "./to-live-person";

const line = (text: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text }] });
const section = (id: string, repeat: SectionAttrs["repeat"], more: Partial<SectionAttrs> = {}): SectionNode => ({
  type: "oakSection",
  attrs: { ...newSectionAttrs(id, "ZZ " + id, "on"), repeat, ...more },
  content: [...tokenNodes(line("I, {{director.name}}, of {{company.name}}"), (key) => ({ key, person: null })), { type: "oakSignature", attrs: { role: "Director", fields: ["signature"] } }],
});
const LIST = "repeat.directors";
const person = (key: string, name = "ZZ Tan", corporate = false): LivePerson =>
  toLivePerson(toRepeatRows([{ person: name, key, values: { "director.name": name, "director.isCorporate": corporate ? "Yes" : "", "item.shares": "10" }, dates: {} }])[0]!, "company");
const stateOf = (doc: TiptapNode, off: ReadonlySet<string> = new Set()): LiveState => {
  const sections = doc.content!.filter((node): node is SectionNode => node.type === "oakSection");
  return {
    v: 1, fields: {}, fieldOrder: [], people: {}, removedPeople: {},
    sections: Object.fromEntries(sections.map((node) => [node.attrs.id, off.has(node.attrs.id) ? { on: false, by: "person", parked: node, pattern: null } : { on: true, by: "default", parked: null, pattern: null }])),
    sectionOrder: sections.map((node) => node.attrs.id),
  };
};
const start = (doc: TiptapNode, people: LivePerson[], off?: ReadonlySet<string>) => startPeople(doc, stateOf(doc, off), { [LIST]: people });
const wire = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
const valid = ({ doc, state }: LiveDocument) => {
  expect(liveStateSchema.safeParse(wire(state)).error).toBeUndefined();
  expect(sectionedDocSchema.safeParse(wire(doc)).error).toBeUndefined();
};

// Any mix of text, plain sections and sections for each director, some of them off.
const parts = fc.array(fc.constantFrom("text", "plain", "each", "each", "each off"), { minLength: 1, maxLength: 7 });
const docOf = (kinds: readonly string[]) => ({ type: "doc", content: kinds.map((kind, i) => (kind === "text" ? line("ZZ " + i) : section("s" + i, kind === "plain" ? null : "directors"))) });
const offOf = (kinds: readonly string[]) => new Set(kinds.flatMap((kind, i) => (kind === "each off" ? ["s" + i] : [])));
const crowd = fc.integer({ min: 0, max: 4 }).map((count) => Array.from({ length: count }, (_, i) => person("officer:o" + i)));

describe("people of a live document", () => {
  it("everyone gets their own copies, in the order the template prints, and what is stored is valid", () => {
    fc.assert(fc.property(parts, crowd, (kinds, people) => {
      const doc = docOf(kinds);
      const live = start(doc, people, offOf(kinds));
      valid(live);
      const expected = listCopies(doc, live.state.sectionOrder.map((id) => ({ id, on: !offOf(kinds).has(id) })), () => people.map((one) => livePersonRow(one, LIST)))
        .flatMap(({ section: own, row }) => (own ? [row ? personCopyId(own.id, row.key) : own.id] : []));
      expect(live.doc.content!.flatMap((node) => (node.type === "oakSection" ? [node.attrs!.id] : []))).toEqual(expected);
      expect(live.state.sectionOrder.filter((id) => expected.includes(id))).toEqual(expected);
    }));
  });

  it("adding a person later gives the same document as choosing them from the start", () => {
    fc.assert(fc.property(parts, crowd, (kinds, people) => {
      fc.pre(people.length > 1);
      const doc = docOf(kinds);
      const later = addPerson(start(doc, people.slice(0, -1), offOf(kinds)), LIST, people.at(-1)!);
      expect(later).toEqual(start(doc, people, offOf(kinds)));
    }));
  });

  it("taking a person out and back returns the same document, edits and all, and never touches anyone else's text", () => {
    fc.assert(fc.property(parts, crowd, fc.nat(), fc.boolean(), (kinds, people, pick, switchOff) => {
      fc.pre(people.length > 0);
      const made = start(docOf(kinds), people, offOf(kinds));
      const key = people[pick % people.length]!.key;
      // Their first copy is typed over, or its section is switched off for everybody, before they go.
      const theirs = made.doc.content!.find((node) => copyOwner(made.state, String(node.attrs?.id))?.person.key === key);
      const edited: LiveDocument = !theirs ? made : switchOff
        ? toggleSection(made, copyOwner(made.state, String(theirs.attrs!.id))!.pattern.attrs.id, false, "person")
        : { ...made, doc: { ...made.doc, content: made.doc.content!.map((node) => (node === theirs ? { ...node, content: [line("ZZ typed over")] } : node)) } };
      const gone = removePerson(edited, LIST, key);
      valid(gone);
      expect(JSON.stringify(gone.doc)).not.toContain('"key":"' + key + '"');
      const others = (live: LiveDocument) => live.doc.content!.filter((node) => copyOwner(edited.state, String(node.attrs?.id))?.person.key !== key);
      expect(others(gone)).toEqual(others(edited));
      // person is ignored for somebody known: they come back with what the document kept.
      const back = addPerson(gone, LIST, person(key, "ZZ Somebody else"));
      valid(back);
      const byId = (live: LiveDocument) => Object.fromEntries(live.doc.content!.flatMap((node) => (node.type === "oakSection" ? [[node.attrs!.id, node]] : [])));
      expect(byId(back)).toEqual(byId(edited));
      expect(others(back)).toEqual(others(edited));
      // Somebody who was last comes back to exactly where they were.
      if (key === people.at(-1)!.key && people.length > 1 && !switchOff) expect(wire(back.doc)).toEqual(wire(edited.doc));
    }));
  });

  it("moving people gives the same document as choosing them in that order, words and all; whoever is switched off comes back to their place", () => {
    fc.assert(fc.property(parts, crowd, fc.array(fc.nat(), { minLength: 4, maxLength: 4 }), fc.nat(), (kinds, people, ranks, pick) => {
      fc.pre(people.length > 1 && kinds.some((kind) => kind.startsWith("each")));
      const made = start(docOf(kinds), people, offOf(kinds));
      const order = [...people].sort((a, b) => ranks[people.indexOf(a)]! - ranks[people.indexOf(b)]!);
      const keys = order.map((one) => one.key);
      const moved = arrangePeople(made, LIST, keys);
      valid(moved);
      const wanted = start(docOf(kinds), order, offOf(kinds));
      expect(moved.doc).toEqual(wanted.doc);
      expect(moved.state.sectionOrder).toEqual(wanted.state.sectionOrder);
      expect(peopleOrder(moved.state, LIST)).toEqual(keys);
      // Off and on, while the others stay or move: back between the same two.
      const key = keys[pick % keys.length]!;
      const gone = arrangePeople(removePerson(moved, LIST, key), LIST, peopleOrder(moved.state, LIST));
      expect(peopleOrder(gone.state, LIST)).toEqual(keys);
      const back = arrangePeople(addPerson(gone, LIST, person(key)), LIST, peopleOrder(gone.state, LIST));
      expect(wire(back.doc)).toEqual(wire(moved.doc));
      expect(findLiveChangeProblem(made, back)).toBeNull();
      expect(findLiveChangeProblem(made, gone)).toBeNull();
    }));
  });

  it("words typed for somebody travel with them, two shareholdings stay together, and the lists of one document stay apart", () => {
    const doc = { type: "doc", content: [section("a", "directors"), section("b", "contacts")] };
    const OTHER = liveListName({ id: "b", title: "ZZ b", repeat: "contacts" })!;
    const both = [person("officer:a", "ZZ A"), person("officer:a#2", "ZZ A"), person("officer:b", "ZZ B")];
    const made = startPeople(doc, stateOf(doc), { [LIST]: both, [OTHER]: both });
    const typed = { ...made, doc: { ...made.doc, content: made.doc.content!.map((node) => (node.attrs!.id === personCopyId("a", "officer:b") ? { ...node, content: [line("ZZ typed for B")] } : node)) } };
    const moved = arrangePeople(typed, LIST, ["officer:b", "officer:a"]);
    expect(moved.state.people[LIST]!.map((one) => one.key)).toEqual(["officer:b", "officer:a", "officer:a#2"]);
    expect(JSON.stringify(moved.doc.content![0])).toContain("ZZ typed for B");
    expect(moved.state.people[OTHER]).toBe(typed.state.people[OTHER]);
    expect(moved.doc.content!.slice(3)).toEqual(typed.doc.content!.slice(3));
    expect(findLiveChangeProblem(typed, moved)).toBeNull();
  });

  it("a name changes for that person only, also between two of one name, and the text itself never changes", () => {
    const live = start(docOf(["each"]), [person("officer:a"), person("officer:b")]);
    const change = { value: "ZZ Tan Ah Moi", source: "person" as const, sourceNote: null, idKey: null, at: "2026-12-23T05:00:00.000Z", byId: null };
    const state = setField(live.state, { key: "name", person: { list: LIST, key: "officer:b" } }, change);
    const names = live.doc.content!.map((node) => livePersonRow(copyOwner(state, String(node.attrs!.id))!.person, LIST).values["director.name"]);
    expect(names).toEqual(["ZZ Tan", "ZZ Tan Ah Moi"]);
    expect(state.people[LIST]![0]).toBe(live.state.people[LIST]![0]);
    expect(state.people[LIST]![1]!.fields).toMatchObject({ name: { source: "person" }, isCorporate: { source: "company" }, "item.shares": { value: "10", source: "person" } });
    expect(setField(live.state, { key: "name", person: { list: LIST, key: "officer:z" } }, change)).toBe(live.state);
  });

  it("ties each field to its person, and leaves the company's own to everybody", () => {
    const [copy] = start(docOf(["each"]), [person("officer:a")]).doc.content!;
    expect(copy!.attrs).toMatchObject({ repeat: null, rule: null });
    expect(copy!.content![0]!.content).toEqual([
      { type: "text", text: "I, " },
      { type: "oakField", attrs: { key: "name", person: { list: LIST, key: "officer:a" } } },
      { type: "text", text: ", of " },
      { type: "oakField", attrs: { key: "company.name", person: null } },
    ]);
  });

  it("a section for some people only makes no copy for the others, now or later", () => {
    const doc = { type: "doc", content: [section("co", "directors", { rule: { field: "director.isCorporate", op: "truthy" } })] };
    const live = addPerson(addPerson(start(doc, [person("officer:a")]), LIST, person("officer:b", "ZZ Pte. Ltd.", true)), LIST, person("officer:c"));
    valid(live);
    expect(live.doc.content!.map((node) => copyOwner(live.state, String(node.attrs!.id))?.person.key)).toEqual(["officer:b"]);
    expect(live.state.people[LIST]).toHaveLength(3);
  });

  it("works for 0, 1 and 12 directors, and for the first one added to none", () => {
    for (const count of [0, 1, 12]) {
      const live = start(docOf(["text", "each", "each"]), Array.from({ length: count }, (_, i) => person("officer:" + i)));
      valid(live);
      expect(live.doc.content).toHaveLength(1 + count * 2);
    }
    const none = start(docOf(["text", "each", "each"]), []);
    expect(addPerson(none, LIST, person("officer:a"))).toEqual(start(docOf(["text", "each", "each"]), [person("officer:a")]));
  });

  it("names lists as the document can store them, and gives each person and section an id of its own", () => {
    expect(liveListName({ id: "x", title: "ZZ Authorised Agents", repeat: "contacts" })).toBe("repeat.contacts.zz_authorised_agents");
    expect(liveListName({ id: "x", title: "", repeat: null })).toBeNull();
    const long = "a".repeat(64);
    const made = [long, "a".repeat(63) + "b", "s1", "s2"].flatMap((id) => ["officer:a", "officer:b", "contact:" + "é".repeat(80)].map((key) => personCopyId(id, key)));
    expect(new Set(made).size).toBe(made.length);
    for (const id of made) expect(id).toMatch(/^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/);
  });
});
