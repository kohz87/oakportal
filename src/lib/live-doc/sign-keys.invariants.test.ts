import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { linkSignMarks } from "@/lib/pdf/link-sign-marks";
import type { SignAnchor } from "@/lib/pdf/sign-anchor-schema";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import { OAK_SIGNATURE, type SectionAttrs, type SignatureAttrs } from "@/lib/templates/sections/oak-node-schemas";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { anchorBox } from "@/server/esigning/anchors/anchor-box";
import { openSignLines, type PlacedBox } from "@/server/esigning/anchors/open-sign-lines";
import { makeLiveExample } from "../../../tests/helpers/make-live-example";
import { checkLiveJson } from "./check-live-json";
import { listSignatureNodes } from "./list-signature-nodes";
import type { LiveDocument } from "./live-document";
import type { LivePerson } from "./live-state-schema";
import { addListedPerson } from "./people/add-listed-person";
import { addPerson } from "./people/add-person";
import { copyOwner } from "./people/copy-owner";
import { dropListedPerson } from "./people/drop-listed-person";
import { madeLineWords } from "./people/made-line-words";
import { removePerson } from "./people/remove-person";
import { replacePerson } from "./people/replace-person";
import { toLivePerson } from "./people/to-live-person";
import { renderLiveHtml } from "./render-live-html";
import { toggleSection } from "./toggle-section";

const LIST = "repeat.directors";
const line = (text: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text }] });
const sign = (role: string): TiptapNode => ({ type: OAK_SIGNATURE, attrs: { role, fields: ["signature", "date"] } });
const director = (i: number): LivePerson => toLivePerson({ key: "officer:o" + i, values: { "director.name": "ZZ D" + i } }, "company");
const officer = (i: number) => ({ name: "ZZ O" + i });

const part = fc.record({ kind: fc.constantFrom("plain", "directors", "each"), use: fc.constantFrom("required" as const, "on" as const, "off" as const), blocks: fc.integer({ min: 1, max: 3 }) });
const starts = fc.record({ parts: fc.array(part, { minLength: 1, maxLength: 4 }), sections: fc.boolean(), directors: fc.nat(3), officers: fc.nat(3) }).map(({ parts, sections, directors, officers }) => {
  // Every signature block of the template says something else, so a line can be told from every other.
  const content = parts.map(({ kind, use, blocks }, i): TiptapNode[] => {
    const signs = Array.from({ length: blocks }, (_, n) => sign("Role " + i + "." + n));
    const own = kind === "each" ? [line("{{#each officers as officer}}"), line("ZZ {{officer.name}}"), ...signs, line("{{/each}}")] : [line("ZZ text"), ...signs];
    const attrs: SectionAttrs = { ...newSectionAttrs("s" + i, "ZZ " + i, use), repeat: kind === "directors" ? "directors" : null };
    return sections ? [{ type: "oakSection", attrs, content: own }] : own;
  });
  const people = Array.from({ length: directors }, (_, i) => ({ key: "officer:o" + i, values: { "director.name": "ZZ D" + i } }));
  return makeLiveExample({ type: "doc", content: content.flat() }, { [LIST]: people, officers: Array.from({ length: officers }, (_, i) => officer(i)) });
});
const step = fc.record({ what: fc.constantFrom("toggle", "add", "remove", "list", "unlist", "replace", "delete", "insert", "finalise", "finalise"), at: fc.nat(20), on: fc.boolean() });

// Whose line each signature block of the text is, in the order they print: what they sign as, and the person of the copy or of the {{#each}}.
function owners({ doc, state }: LiveDocument): string[] {
  const nameOf = (person: LivePerson | undefined) => (person ? (person.other ?? "") + person.fields.name!.value : "");
  const read = (node: TiptapNode, section: LivePerson | undefined): string[] =>
    listSignatureNodes(node).map(({ attrs }) => {
      const { role, person } = attrs as SignatureAttrs;
      return role + "/" + nameOf(section ?? (person ? state.people[person.list]!.find((one) => one.key === person.key) : undefined));
    });
  return (doc.content ?? []).flatMap((node) => read(node, node.type === "oakSection" ? copyOwner(state, String(node.attrs!.id))?.person : undefined));
}
const marksOf = (live: LiveDocument) => linkSignMarks(renderLiveHtml(live)).marks.map(({ mark }) => mark);

function run(live: LiveDocument, { what, at, on }: { what: string; at: number; on: boolean }, made: LiveDocument, newId: () => string): LiveDocument {
  const words = madeLineWords(made);
  const pick = <T>(list: readonly T[]): T | undefined => list[at % Math.max(1, list.length)];
  const change = (edit: (content: TiptapNode[]) => TiptapNode[]): LiveDocument => {
    if (live.state.sectionOrder.length === 0) return { ...live, doc: { ...live.doc, content: edit(live.doc.content!) } };
    const chosen = pick(live.doc.content!);
    return { ...live, doc: { ...live.doc, content: live.doc.content!.map((node) => (node === chosen ? { ...node, content: edit(node.content!) } : node)) } };
  };
  const officers = live.state.people.officers ?? [];
  if (what === "toggle") return toggleSection(live, pick(live.state.sectionOrder) ?? "", on, "person");
  if (what === "add") return addPerson(live, LIST, director(at % 5));
  if (what === "remove") return removePerson(live, LIST, "officer:o" + (at % 5));
  if (what === "list") return addListedPerson(live, "officers", { idKey: null, fields: { name: { value: "ZZ New " + newId(), source: "company" } } }, words, newId) ?? live;
  if (what === "unlist") return dropListedPerson(live, "officers", pick(officers)?.key ?? "", words);
  if (what === "replace") {
    const [list, people] = pick(Object.entries(live.state.people)) ?? ["", []];
    return { ...live, state: replacePerson(live.state, { list, key: people[0]?.key ?? "" }, newId()) };
  }
  if (what === "insert") return change((content) => content.toSpliced(at % (content.length + 1), 0, { type: OAK_SIGNATURE, attrs: { role: "Added " + newId(), fields: ["signature"], id: newId(), person: null } }));
  if (what === "delete") return change((content) => {
    const chosen = pick(content.filter((node) => node.type === OAK_SIGNATURE));
    const left = content.filter((node) => node !== chosen);
    return left.length > 0 ? left : [{ type: "paragraph" }];
  });
  return live;
}

describe("the keys of signature lines, by which boxes for signing are placed", () => {
  it("belong to one role and person for good, whatever is added, taken out, switched and replaced; every block has one box or is listed", () => {
    let boxes = 0;
    fc.assert(fc.property(starts, fc.array(step, { minLength: 1, maxLength: 14 }), (made, steps) => {
      if (!made.doc.content?.length) return;
      let next = 0;
      const newId = () => "n" + ++next;
      const ownerOfKey = new Map<string, string>();
      const keyOfOwner = new Map<string, string>();
      // As an envelope keeps them: whose line a box was put on, and the key it follows.
      let placed: { key: string; owner: string }[] = [];
      let live = made;
      for (const one of [...steps, { what: "finalise", at: 0, on: true }]) {
        const after = run(live, one, made, newId);
        if (!after.doc.content?.length) continue;
        live = after;
        expect(checkLiveJson(JSON.parse(JSON.stringify({ contentJson: live.doc, liveState: live.state })))).toEqual(live);
        const whose = owners(live);
        const marks = marksOf(live);
        const signs = marks.filter((mark) => mark.field === "signature");
        // No mark was dropped for sharing a key.
        expect(signs).toHaveLength(whose.length);
        signs.forEach(({ key }, i) => {
          expect(ownerOfKey.get(key) ?? whose[i]).toBe(whose[i]);
          expect(keyOfOwner.get(whose[i]!) ?? key).toBe(key);
          ownerOfKey.set(key, whose[i]!);
          keyOfOwner.set(whose[i]!, key);
        });
        if (one.what !== "finalise") continue;
        const anchors: SignAnchor[] = marks.map((mark, i) => ({ ...mark, page: 1 + (i % 3), x: 0.1, y: i / 100, width: 0.3, height: 0.005 }));
        const byKey = new Map(anchors.map((anchor) => [anchor.key, anchor]));
        placed = placed.filter((box) => byKey.has(box.key));
        for (const box of placed) expect(box.owner).toBe(ownerOfKey.get(box.key));
        const rows = (): PlacedBox[] => placed.map(({ key }) => ({ ...anchorBox(byKey.get(key)!), anchorKey: key }));
        const listed = new Set(openSignLines(anchors, rows()).map((block) => block.key + "|signature"));
        for (const { key } of signs) expect(Number(listed.has(key)) + placed.filter((box) => box.key === key).length).toBe(1);
        // A person assigns every other block that is listed; the rest stays listed.
        placed = [...placed, ...[...listed].filter((_, i) => i % 2 === 0).map((key) => ({ key, owner: ownerOfKey.get(key)! }))];
        boxes += placed.length;
      }
    }), { numRuns: 500 });
    expect(boxes).toBeGreaterThan(500);
  });

  it("of a document stored before blocks had ids are those it was printed with", () => {
    fc.assert(fc.property(starts, (made) => {
      if (!made.doc.content?.length) return;
      const old = JSON.parse(JSON.stringify({ contentJson: made.doc, liveState: made.state }, (key, value: unknown) => {
        if (key !== "attrs" || !(value as { fields?: unknown }).fields) return value;
        return { ...(value as object), id: undefined, person: undefined };
      })) as { contentJson: unknown; liveState: unknown };
      expect(JSON.stringify(old)).not.toContain('"id":"1"');
      expect(marksOf(checkLiveJson(old)).map((mark) => mark.key)).toEqual(marksOf(made).map((mark) => mark.key));
    }), { numRuns: 200 });
  });

  it("deleting the first of two blocks leaves the second its key, and a block added later never takes the old one's", () => {
    const made = makeLiveExample({ type: "doc", content: [sign("Chairman"), sign("Secretary")] }, {});
    const [chairman, secretary] = marksOf(made).filter((mark) => mark.field === "signature").map((mark) => mark.key);
    const without = { ...made, doc: { ...made.doc, content: made.doc.content!.slice(1) } };
    expect(marksOf(without)[0]).toMatchObject({ key: secretary, role: "Secretary" });
    const again = run(without, { what: "insert", at: 0, on: true }, made, () => "zz1");
    expect(marksOf(again).map((mark) => mark.key)).not.toContain(chairman);
  });

  it("two blocks of one section with the same id are refused, and so is a block for somebody the document does not have", () => {
    const made = makeLiveExample({ type: "doc", content: [sign("Chairman"), sign("Secretary")] }, {});
    const stored = (attrs: object) => ({ contentJson: { ...made.doc, content: [made.doc.content![0]!, { ...made.doc.content![1]!, attrs: { ...made.doc.content![1]!.attrs, ...attrs } }] }, liveState: made.state });
    expect(() => checkLiveJson(stored({ id: made.doc.content![0]!.attrs!.id }))).toThrow("same id");
    expect(() => checkLiveJson(stored({ person: { list: "officers", key: "p1" } }))).toThrow("does not have");
  });
});
