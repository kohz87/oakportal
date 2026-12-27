import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { makeLiveExample } from "../../../../tests/helpers/make-live-example";
import { checkLiveJson } from "../check-live-json";
import type { LiveDocument } from "../live-document";
import { renderLiveHtml } from "../render-live-html";
import { arrangeLive } from "../sections/arrange-live";
import { liveSectionRows } from "../sections/live-section-rows";
import { switchLiveSection } from "../sections/switch-live-section";
import { setField } from "../set-field";
import { addPerson } from "./add-person";
import { arrangePeople } from "./arrange-people";
import { peopleOrder } from "./people-order";
import { removePerson } from "./remove-person";
import { toLivePerson } from "./to-live-person";

const LIST = "repeat.directors";
const line = (text: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text }] });
const section = (id: string, attrs: Partial<SectionAttrs>, ...content: TiptapNode[]): TiptapNode => ({ type: "oakSection", attrs: { ...newSectionAttrs(id, "ZZ " + id, "on"), ...attrs }, content });
// A row of a table that was cut where it repeats.
const row = (...cells: string[]): TiptapNode => ({
  type: "table", attrs: { look: { left: 0, cut: 1 } },
  content: [{ type: "tableRow", content: cells.map((text) => ({ type: "tableCell", attrs: { look: { lines: { top: null, right: null, bottom: null, left: null }, edge: { top: null, bottom: null }, padding: { top: 0, right: 5, bottom: 0, left: 5 }, align: "top" } }, content: [line(text)] })) }],
});
const TEMPLATE: TiptapNode = { type: "doc", content: [
  section("open", {}, line("ZZ opening")),
  section("head", { numbered: true }, line("ZZ LOANS"), row("ZZ Lender", "ZZ Part")),
  section("body", { repeat: "directors", partOf: "head" }, row("Of {{director.name}}", "{{item.zz_part}}")),
  section("next", { numbered: true }, line("ZZ NEXT")),
] };
const person = (at: number, from: "officer" | "contact" = "officer") => ({ key: from + ":" + at, values: { "director.name": "ZZ P" + at, "item.zz_part": "" } });
const step = fc.oneof(
  fc.record({ kind: fc.constant("move" as const), who: fc.nat(4), to: fc.nat(4) }),
  fc.record({ kind: fc.constant("person" as const), who: fc.nat(4), to: fc.nat(1) }),
  fc.record({ kind: fc.constant("say" as const), who: fc.nat(4), to: fc.nat(99) }),
  fc.record({ kind: fc.constant("switch" as const), who: fc.constantFrom(0, 1), to: fc.nat(1) }),
  fc.record({ kind: fc.constant("section" as const), who: fc.nat(2), to: fc.nat(2) }),
);

describe("a numbered section with words for each person, whose field somebody made", () => {
  it("keeps its heading once, one table and each person's own answer with them, however people are moved, switched, added and answered", () => {
    fc.assert(fc.property(fc.integer({ min: 1, max: 3 }), fc.array(step, { maxLength: 12 }), (count, steps) => {
      let live: LiveDocument = makeLiveExample(TEMPLATE, { [LIST]: Array.from({ length: count }, (_, at) => person(at)) });
      const said = new Map<string, string>();
      // The last two come from Contacts.
      const keyOf = (at: number) => person(at, at < 3 ? "officer" : "contact").key;
      for (const { kind, who, to } of steps) {
        const here = live.state.people[LIST]!.map(({ key }) => key);
        if (kind === "move") {
          const keys = peopleOrder(live.state, LIST);
          live = arrangePeople(live, LIST, keys.filter((_, at) => at !== who).toSpliced(to, 0, ...keys.slice(who, who + 1)));
        } else if (kind === "person") live = here.includes(keyOf(who)) ? removePerson(live, LIST, keyOf(who)) : addPerson(live, LIST, toLivePerson(person(who, who < 3 ? "officer" : "contact"), "company"));
        else if (kind === "say") {
          if (!here.includes(keyOf(who))) continue;
          said.set(keyOf(who), "part-" + who + "-" + to + ";");
          live = { ...live, state: setField(live.state, { key: "item.zz_part", person: { list: LIST, key: keyOf(who) } }, { value: said.get(keyOf(who))!, source: "person", sourceNote: null, idKey: null, at: "2026-12-27T01:02:03.000Z", byId: null }) };
        } else if (kind === "switch") live = switchLiveSection(live, who === 0 ? "head" : "next", to === 1);
        else {
          const ids = ["open", "head", "next"];
          live = arrangeLive(live, ids.filter((_, at) => at !== who).toSpliced(to, 0, ids[who]!));
        }
        expect(checkLiveJson(JSON.parse(JSON.stringify({ contentJson: live.doc, liveState: live.state })))).toEqual(live);
        const rows = liveSectionRows(live);
        expect(rows.map(({ id }) => id).sort()).toEqual(["head", "next", "open"]);
        const html = renderLiveHtml(live);
        const isOn = rows.find(({ id }) => id === "head")!.on;
        const people = live.state.people[LIST]!.map(({ key }) => key);
        expect(people).toEqual(peopleOrder(live.state, LIST).filter((key) => people.includes(key)));
        expect(html.split("ZZ LOANS").length - 1).toBe(isOn ? 1 : 0);
        expect(html.split("<table").length - 1).toBe(isOn ? 1 : 0);
        // Each with what was said about them, in the order of the list.
        const shown = [...html.matchAll(/Of ZZ P(\d)|part-\d-\d+;/g)].map(([all, at]) => (at ? "P" + at : all));
        expect(shown).toEqual(isOn ? people.flatMap((key) => ["P" + key.slice(-1), ...(said.has(key) ? [said.get(key)!] : [])]) : []);
      }
    }), { numRuns: 400 });
  });
});
