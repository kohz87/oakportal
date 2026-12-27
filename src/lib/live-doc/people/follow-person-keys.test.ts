import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { checkLiveJson } from "@/lib/live-doc/check-live-json";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import type { LivePerson } from "@/lib/live-doc/live-state-schema";
import { refillLive } from "@/lib/live-doc/refill-live";
import { renderLiveHtml } from "@/lib/live-doc/render-live-html";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { makeLiveExample } from "../../../../tests/helpers/make-live-example";
import { followPersonKeys } from "./follow-person-keys";
import { personCopyId } from "./person-copy-id";
import { setListedPeople } from "./set-listed-people";
import { toLivePerson } from "./to-live-person";

const LIST = "repeat.shareholders";
const line = (text: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text }] });
const person = (key: string, name: string, idKey: string | null = null): LivePerson => toLivePerson({ key, idKey, values: { "shareholder.name": name, ...(idKey ? { "shareholder.idNumber": "S••••567D" } : {}) } } as never, "company");
const paper = (people: LivePerson[]): LiveDocument =>
  setListedPeople(makeLiveExample({ type: "doc", content: [{ type: "oakSection", attrs: newSectionAttrs("a", "ZZ", "on"), content: [line("ZZ start.")] }, { type: "oakSection", attrs: { ...newSectionAttrs("s", "ZZ Holders", "on"), repeat: "shareholders" }, content: [line("ZZ by {{shareholder.name}};")] }] }, {}), LIST, people, { at: "2026-12-28T00:00:00.000Z", byId: null });
const write = (live: LiveDocument, key: string, words: string): LiveDocument => ({ ...live, doc: { ...live.doc, content: live.doc.content!.map((node) => (node.attrs?.id === personCopyId("s", key) ? { ...node, content: [...node.content!, line(words)] } : node)) } });
const text = (live: LiveDocument) => renderLiveHtml(live).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
const NAMES = ["ZZ Mei Tan", "ZZ Lim", "ZZ Ong"];

describe("somebody listed under another key since", () => {
  // Counterexample found: after "Yes, one person" the shareholder stood in the list twice, once switched off with what was typed in their part.
  it("keeps what was written in their part, and nobody is left behind, whoever was linked to a contact or parted from one", () => {
    const people = fc.uniqueArray(fc.record({ at: fc.nat(2), was: fc.boolean(), now: fc.boolean(), numbered: fc.boolean() }), { selector: ({ at }) => at, minLength: 1 });
    fc.assert(
      fc.property(people, (all) => {
        const keyOf = (at: number, isLinked: boolean) => (isLinked ? "contact:c" : "shareholder:h") + at;
        const listed = (when: "was" | "now") => all.map((one) => person(keyOf(one.at, one[when]), NAMES[one.at]!, one.numbered ? "shareholder:h" + one.at : null));
        const mine = all.reduce((live, one) => write(live, keyOf(one.at, one.was), "own" + one.at), paper(listed("was")));
        const next = refillLive(paper(listed("now")), mine)!;
        expect(text(next)).toBe(["ZZ start.", ...all.map(({ at }) => "ZZ by " + NAMES[at] + "; own" + at)].join(" "));
        expect(next.state.people[LIST]!.map(({ key }) => key)).toEqual(all.map(({ at, now }) => keyOf(at, now)));
        expect(next.state.removedPeople[LIST] ?? []).toEqual([]);
        checkLiveJson(JSON.parse(JSON.stringify({ contentJson: next.doc, liveState: next.state })));
      }),
    );
  });

  it("another person of the name, or one with another number, is not taken for them", () => {
    const mine = write(paper([person("shareholder:h1", NAMES[0]!, "shareholder:h1")]), "shareholder:h1", "own");
    expect(followPersonKeys(mine, paper([person("contact:c2", NAMES[0]!, "shareholder:h2")]))).toBe(mine);
    const two = write(paper([person("shareholder:h1", NAMES[0]!), person("shareholder:h2", NAMES[0]!)]), "shareholder:h1", "own");
    expect(followPersonKeys(two, paper([person("contact:c1", NAMES[0]!)]))).toBe(two);
    expect(followPersonKeys(mine, paper([person("shareholder:h9", NAMES[0]!)]))).toBe(mine);
  });
});
