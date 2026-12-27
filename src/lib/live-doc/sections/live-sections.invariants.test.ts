import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { makeLiveExample } from "../../../../tests/helpers/make-live-example";
import { checkLiveJson } from "../check-live-json";
import { findLiveChangeProblem } from "../find-live-change-problem";
import type { LiveDocument } from "../live-document";
import { addPerson } from "../people/add-person";
import { arrangePeople } from "../people/arrange-people";
import { peopleOrder } from "../people/people-order";
import { removePerson } from "../people/remove-person";
import { refillLive } from "../refill-live";
import { renderLiveHtml } from "../render-live-html";
import { setField } from "../set-field";
import { textSectionAttrs } from "../text-section-attrs";
import { toggleSection } from "../toggle-section";
import { addLiveSections } from "./add-live-sections";
import { arrangeLive } from "./arrange-live";
import { baseSectionIds } from "./base-section-ids";
import { joinSentSections } from "./join-sent-sections";
import { liveSectionRows } from "./live-section-rows";
import { moveLiveSection } from "./move-live-section";
import { orderWithAdded } from "./order-with-added";
import { removeLiveSections } from "./remove-live-sections";
import { sectionGroups } from "./section-groups";
import { switchLiveSection } from "./switch-live-section";

const line = (text: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text }] });
const section = (id: string, attrs: Partial<SectionAttrs>, ...content: TiptapNode[]): TiptapNode => ({ type: "oakSection", attrs: { ...newSectionAttrs(id, "ZZ " + id, "on"), ...attrs }, content });
const listed = (key: string, name: string, tag: string) => ({ key, idKey: null, fromContacts: false, values: { [tag + ".name"]: name } });
const DATA = { company: { name: "ZZ Kopi Lane Pte. Ltd." }, bank: "", "repeat.directors": [listed("officer:a", "ZZ Tan", "director"), listed("officer:b", "ZZ Lim", "director")], "repeat.shareholders": [listed("holder:a", "ZZ Holdings", "shareholder")] };

// A document lists only the people a section of it is repeated for.
const makeExample = (doc: TiptapNode): LiveDocument => {
  const has = (repeat: string) => JSON.stringify(doc).includes('"repeat":"' + repeat + '"');
  return makeLiveExample(doc, Object.fromEntries(Object.entries(DATA).filter(([key]) => !key.startsWith("repeat.") || has(key.slice("repeat.".length)))));
};

const partOf = (id: string, kind: string): TiptapNode =>
  kind === "text" ? line("Loose " + id)
  : kind === "each" ? section(id, { repeat: "directors" }, line("I, {{director.name}}, say " + id), { type: "oakSignature", attrs: { role: "Director", fields: ["signature"] } })
  : kind === "holders" ? section(id, { repeat: "shareholders" }, line("Held by {{shareholder.name}} of {{shareholder.email}} " + id))
  : kind === "under" ? section(id + "-1", { repeat: "directors", partOf: id }, line("Under " + id + " for {{director.name}}"))
  : section(id, { numbered: kind !== "plain" && kind !== "always", use: kind === "always" ? "required" : kind === "off" ? "off" : "on" }, line("HEAD " + id), line("Words of " + id + " with {{bank}} and {{ask." + id.replace("-", "") + "}}"));
// "group": a numbered heading with what prints for each person under it, which is one section of the list.
const nodesOf = (id: string, kind: string): TiptapNode[] => (kind === "group" ? [partOf(id, "numbered"), partOf(id, "under")] : [partOf(id, kind)]);
const KINDS = ["text", "plain", "always", "numbered", "numbered", "off", "each", "each", "group", "group"];
// Some have no section at all, as the oldest templates.
const documents = fc.oneof({ weight: 1, arbitrary: fc.constant(["text"]) }, { weight: 8, arbitrary: fc.array(fc.constantFrom(...KINDS), { minLength: 2, maxLength: 6 }) })
  .map((kinds) => makeExample({ type: "doc", content: [partOf("first", kinds[0] === "text" && kinds.length === 1 ? "text" : "always"), ...kinds.slice(1).flatMap((kind, i) => nodesOf("s" + i, kind))] }));
const PIECES = ["plain", "always", "numbered", "each", "holders", "group"].map((kind) => makeExample({ type: "doc", content: nodesOf("here-" + kind, kind) }));

type Step = { what: "add" | "move" | "switch" | "write" | "answer" | "person" | "order" | "remove" | "undo"; a: number; b: number };
const steps = fc.array(fc.record({ what: fc.constantFrom<Step["what"]>("add", "add", "move", "move", "switch", "write", "answer", "person", "order", "remove", "undo"), a: fc.nat(20), b: fc.nat(20) }), { maxLength: 12 });
type Run = { live: LiveDocument; past: LiveDocument[]; said: Map<string, string> };

// What somebody at the page may do, by the functions the page uses.
const step = (run: Run, { what, a, b }: Step, at: number): Run => {
  const { live, past, said } = run;
  const rows = liveSectionRows(live);
  const row = rows[a % rows.length]!;
  const go = (next: LiveDocument, words = said): Run => (next === live ? run : { live: next, past: [...past, live], said: words });
  const [person] = live.state.people["repeat.directors"] ?? [];
  if (what === "undo") return past.length > 0 ? { live: past.at(-1)!, past: past.slice(0, -1), said } : run;
  if (what === "add") {
    const piece = PIECES[a % PIECES.length]!;
    const ids = baseSectionIds(piece.state);
    return Object.hasOwn(live.state.sections, ids[0]!) ? run : go(addLiveSections(live, piece, orderWithAdded(live, ids, b % (rows.length + 1), false)));
  }
  if (what === "move") return go(moveLiveSection(live, row.id, b % rows.length));
  if (what === "switch") return go(switchLiveSection(live, row.id, !row.on));
  if (what === "remove") return row.added && live.doc.content!.length > 1 ? go(removeLiveSections(live, sectionGroups(live.state, textSectionAttrs(live.doc)).find(([id]) => id === row.id)!)) : run;
  if (what === "person") return person ? go(removePerson(live, "repeat.directors", person.key)) : go((live.state.removedPeople["repeat.directors"] ?? []).reduce((doc, one) => addPerson(doc, "repeat.directors", one), live));
  if (what === "order") return go(arrangePeople(live, "repeat.directors", peopleOrder(live.state, "repeat.directors").toReversed()));
  if (what === "answer") {
    const key = live.state.fieldOrder[a % Math.max(1, live.state.fieldOrder.length)];
    return key ? go({ ...live, state: setField(live.state, { key, person: null }, { value: "typed" + b, source: "person", sourceNote: null, idKey: null, at: "2026-12-26T00:00:00.000Z", byId: "zz" }) }) : run;
  }
  const words = "own" + at;
  const node = live.doc.content![a % live.doc.content!.length]!;
  if (node.type !== "oakSection") return run;
  return go({ ...live, doc: { ...live.doc, content: live.doc.content!.map((one) => (one === node ? { ...one, content: [...one.content!, line(words)] } : one)) } }, new Map([...said, [words, String(node.attrs!.id)]]));
};
const play = (start: LiveDocument, all: readonly Step[]) => all.reduce((run: Run, one, at) => step(run, one, at), { live: start, past: [], said: new Map() });
const asSent = (live: LiveDocument) => JSON.parse(JSON.stringify({ contentJson: live.doc, liveState: live.state })) as { contentJson: unknown; liveState: unknown };
const problem = (before: LiveDocument, after: LiveDocument, pieces: readonly LiveDocument[]) => findLiveChangeProblem(joinSentSections(before, after, pieces), after);

describe("the sections of one document, in any order, switched, added and taken out", () => {
  it("numbers run from 1 without a gap over what prints, and what always prints is there", () => {
    fc.assert(fc.property(documents, steps, (start, all) => {
      const { live } = play(start, all);
      if (!live.doc.content?.length) return;
      const rows = liveSectionRows(live);
      const numbered = rows.filter(({ about, on }) => on && about.startsWith("Numbered"));
      expect(numbered.map(({ number }) => number)).toEqual(numbered.map((_, i) => i + 1 + "."));
      expect(rows.filter(({ on }) => !on).every(({ number }) => number === null)).toBe(true);
      const html = renderLiveHtml(live);
      // What stands under a heading prints for each person right after it, and only with it.
      const under = [...html.matchAll(/(HEAD|Under) (s\d+|here-[a-z]+)/g)].map(([, what, id]) => [what, id]);
      const listed = live.state.people["repeat.directors"]?.length ?? 0;
      for (const { id, on } of rows.filter(({ about }) => about.includes("for each director"))) {
        const at = under.findIndex(([what, one]) => what === "HEAD" && one === id);
        expect([at >= 0, under.filter(([what, one]) => what === "Under" && one === id).length]).toEqual([on, on ? listed : 0]);
        if (on) expect(under.slice(at + 1, at + 1 + listed)).toEqual(Array(listed).fill(["Under", id]));
      }
      expect([...html.matchAll(/HEAD (s\d+|here-numbered|here-group)/g)].map(([, id]) => id).filter((id) => rows.find((row) => row.id === id)?.about.startsWith("Numbered"))).toEqual(numbered.map(({ id }) => id));
      for (const { id, on } of rows.filter(({ always, name }) => always && name.startsWith("ZZ"))) expect([on, html.includes("Words of " + id)]).toEqual([true, true]);
      checkLiveJson(asSent(live));
    }), { numRuns: 500 });
  });

  it("every typed word is in its section, whatever became of the others, and every answer stays", () => {
    fc.assert(fc.property(documents, steps, (start, all) => {
      const { live, said } = play(start, all.filter(({ what }) => what !== "undo" && what !== "remove" && what !== "person"));
      const words = JSON.stringify([live.doc, Object.values(live.state.sections).map(({ parked }) => parked)]);
      for (const [own, id] of said) {
        expect(words).toContain(own);
        const node = live.doc.content!.find((one) => one.attrs?.id === id) ?? live.state.sections[id]!.parked!;
        expect(JSON.stringify(node)).toContain(own);
      }
      const answers = all.reduce((run: Run & { typed: Map<string, string> }, one, at) => {
        if (["undo", "remove", "person"].includes(one.what)) return run;
        const next = step(run, one, at);
        const key = run.live.state.fieldOrder[one.a % Math.max(1, run.live.state.fieldOrder.length)];
        return { ...next, typed: one.what === "answer" && key ? new Map([...run.typed, [key, "typed" + one.b]]) : run.typed };
      }, { live: start, past: [], said: new Map(), typed: new Map() });
      for (const [key, value] of answers.typed) expect(live.state.fields[key]!.value).toBe(value);
    }), { numRuns: 500 });
  });

  it("is a change the server takes with the pieces it made itself, also after an earlier save, and never without them", () => {
    fc.assert(fc.property(documents, steps, steps, (start, first, then) => {
      const saved = play(start, first);
      const last = then.reduce((run: Run, one, at) => step(run, one, at + 100), saved);
      if (!saved.live.doc.content?.length || !last.live.doc.content?.length) return;
      expect(problem(start, saved.live, PIECES)).toBeNull();
      expect(problem(saved.live, last.live, PIECES)).toBeNull();
      const added = baseSectionIds(last.live.state).filter((id) => id.startsWith("here-") && !Object.hasOwn(start.state.sections, id));
      if (added.length > 0) expect(problem(start, last.live, [])).not.toBeNull();
    }), { numRuns: 500 });
  });

  it("keeps the text of an older document that is in no section when its sections are moved", () => {
    const start = makeExample({ type: "doc", content: [partOf("a", "plain"), partOf("b", "plain")] });
    const older = { ...start, doc: { ...start.doc, content: [start.doc.content![0]!, line("ZZ loose"), start.doc.content![1]!] } };
    expect(moveLiveSection(older, "a", 1).doc.content).toEqual([start.doc.content![1], line("ZZ loose"), start.doc.content![0]]);
  });

  it("refuses a section that is not of this document, settings that were changed, and one of the template that was left out", () => {
    const start = makeExample({ type: "doc", content: [partOf("a", "always"), partOf("b", "numbered"), partOf("c", "plain")] });
    const [piece] = PIECES;
    const added = addLiveSections(start, piece!, ["here-plain", "a", "b", "c"]);
    const other = (change: Partial<SectionAttrs>, id = "here-plain"): LiveDocument => ({ ...added, doc: { ...added.doc, content: added.doc.content!.map((node) => (node.attrs!.id === id ? { ...node, attrs: { ...node.attrs, ...change } } : node)) } });
    expect(problem(start, added, [piece!])).toBeNull();
    expect(problem(start, other({ numbered: true }), [piece!])).not.toBeNull();
    expect(problem(start, other({ title: "ZZ Another" }), [piece!])).not.toBeNull();
    expect(problem(start, other({ numbered: false }, "b"), [piece!])).not.toBeNull();
    expect(problem(start, removeLiveSections(start, ["c"]), [])).not.toBeNull();
  });

  it("a draft from before a heading and what stands under it were one section keeps every word, and is one section then", () => {
    const older = (doc: TiptapNode): TiptapNode => ({ ...doc, content: doc.content!.map((node) => (node.attrs?.partOf ? { ...node, attrs: Object.fromEntries(Object.entries(node.attrs).filter(([name]) => name !== "partOf")) } : node)) });
    const text: TiptapNode = { type: "doc", content: [partOf("first", "always"), ...nodesOf("s9", "group"), section("s9-2", { partOf: "s9" }, line("Last words of s9")), partOf("s10", "numbered")] };
    fc.assert(fc.property(steps, (all) => {
      const { live, said } = play(makeExample(older(text)), all.filter(({ what }) => what === "write" || what === "person"));
      const now = refillLive(makeExample(text), live);
      expect(now).not.toBeNull();
      expect(liveSectionRows(now!).map(({ id }) => id)).toEqual(["first", "s9", "s10"]);
      for (const own of said.keys()) expect(JSON.stringify(now)).toContain(own);
    }), { numRuns: 100 });
  });

  it("read again from the answers, a document has every word it had, in the order of the answers", () => {
    fc.assert(fc.property(documents, steps, (start, all) => {
      const { live } = play(start, all.filter(({ what }) => what !== "person" && what !== "order" && what !== "answer"));
      const order = baseSectionIds(live.state);
      if (order.length === 0) return;
      const pieces = PIECES.filter((one) => order.includes(baseSectionIds(one.state)[0]!));
      // What the server makes of the answers: every section, switched as here.
      const all1 = pieces.reduce((doc, one) => addLiveSections(doc, one, order), pieces.length === 0 ? addLiveSections(removeLiveSections(addLiveSections(start, PIECES[0]!, order), ["here-plain"]), PIECES[0]!, order) : start);
      const made = pieces.length === 0 ? removeLiveSections(all1, ["here-plain"]) : all1;
      const switched = [...order].sort((a, b) => Number(live.state.sections[b]!.on) - Number(live.state.sections[a]!.on)).reduce((doc, id) => (live.state.sections[id]!.by === "required" ? doc : toggleSection(doc, id, live.state.sections[id]!.on, live.state.sections[id]!.by as "person")), made);
      // Read while the page has the sections in another order still, as after the first letter in two windows.
      const now = refillLive(switched, arrangeLive(live, [...order].reverse()));
      expect(now).not.toBeNull();
      expect(renderLiveHtml(now!)).toBe(renderLiveHtml(live));
      expect(baseSectionIds(now!.state)).toEqual(order);
    }), { numRuns: 500 });
  });
});
