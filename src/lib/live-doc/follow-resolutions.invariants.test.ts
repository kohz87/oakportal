import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { wordingOnly } from "@/app/(staff)/documents/generate/_lib/wording-only";
import type { ResolutionList } from "@/lib/templates/resolutions/resolution-list-schema";
import { resolutionsFromText } from "@/lib/templates/resolutions/resolutions-from-text";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { ALL_RESOLUTIONS, makeResolutionCase, resolutionCases } from "../../../tests/helpers/resolution-live-cases";
import { blankResolution } from "./blank-resolution";
import { checkLiveJson } from "./check-live-json";
import { followResolutions } from "./follow-resolutions";
import { hasOwnWording } from "./has-own-wording";
import type { LiveDocument } from "./live-document";
import { refillLive } from "./refill-live";
import { renderLiveHtml } from "./render-live-html";
import { takeBlankResolution } from "./take-blank-resolution";
import { typedResolutionCopies } from "./typed-resolution-copies";

const line = (text: string): TiptapNode => ({ type: "paragraph", ...(text ? { content: [{ type: "text", text }] } : {}) });
const valid = (live: LiveDocument) => checkLiveJson(JSON.parse(JSON.stringify({ contentJson: live.doc, liveState: live.state })));
const write = (live: LiveDocument, id: string, said: string): LiveDocument => ({ ...live, doc: { ...live.doc, content: live.doc.content!.map((node) => (node.attrs?.id === id ? { ...node, content: [...node.content!, line(said)] } : node)) } });

describe("a person's own wording when the resolutions of a document change", () => {
  it("whatever is added, removed, moved or switched, a document nobody wrote in is what the server makes", () => {
    fc.assert(fc.property(resolutionCases, resolutionCases, (a, b) => {
      const now = refillLive(makeResolutionCase(b), makeResolutionCase(a));
      expect(now).not.toBeNull();
      expect(renderLiveHtml(now!)).toBe(renderLiveHtml(makeResolutionCase(b)));
      expect(now!.state.sectionOrder).toEqual(makeResolutionCase(b).state.sectionOrder);
      expect(hasOwnWording(makeResolutionCase(a), now!)).toBe(false);
      valid(now!);
    }), { numRuns: 300 });
  });

  it("own words in a resolution stay in it while it is in the list, and go with it", () => {
    fc.assert(fc.property(resolutionCases, resolutionCases, fc.constantFrom(...ALL_RESOLUTIONS.map(({ id }) => id)), (a, b, id) => {
      const mine = write(makeResolutionCase(a), "res-" + id, "own words");
      const wrote = renderLiveHtml(mine).includes("own words");
      const now = refillLive(makeResolutionCase(b), mine)!;
      expect(now).not.toBeNull();
      valid(now);
      const item = b.list.items.find((one) => one.id === id);
      expect(renderLiveHtml(now).includes("own words")).toBe(wrote && item !== undefined && item.on !== false);
      expect(JSON.stringify(now).includes("own words")).toBe(wrote && item !== undefined);
    }), { numRuns: 300 });
  });

  it("own words elsewhere stay whatever becomes of the resolutions", () => {
    fc.assert(fc.property(resolutionCases, resolutionCases, (a, b) => {
      expect(renderLiveHtml(refillLive(makeResolutionCase(b), write(makeResolutionCase(a), "open", "own words"))!)).toContain("own words");
    }));
  });
});

const typedCases = fc.record({
  subject: fc.constantFrom("", "ZZ Older subject"),
  items: fc.array(fc.record({ heading: fc.constantFrom("ZZ FIRST", "ZZ Second", ""), body: fc.constantFrom("RESOLVED so.", "RESOLVED one.\n\nAnd two.", "One\nline {{more}}") }), { minLength: 1, maxLength: 4 }),
  people: fc.constantFrom<number[]>([0, 1], []),
  kept: fc.boolean(),
}).map(({ subject, items, people, kept }) => {
  const text = [...(subject ? [subject] : []), ...items.map(({ heading, body }) => "## " + heading + "\n" + body)].join("\n");
  const at = { people, solvent: "" };
  const old = makeResolutionCase({ list: { subject: "", items: [] }, ...at }, text);
  const now = (list: ResolutionList) => makeResolutionCase({ list, ...at });
  return { count: items.length, old: (live: (one: LiveDocument) => LiveDocument) => (kept ? wordingOnly(live(old)) : live(old)), list: resolutionsFromText(text)!, now };
});
const withPeople = (live: LiveDocument, list: string, people: LiveDocument["state"]["people"][string]): LiveDocument => ({ ...live, state: { ...live.state, people: { ...live.state.people, [list]: people } } });
const copies = (live: LiveDocument) => typedResolutionCopies(live).map(({ copy }) => copy.attrs.id);
const words = (live: LiveDocument) => renderLiveHtml(live).replace(/^[\s\S]*<body[^>]*>/, "").replace(/<[^>]+>/g, " ").replaceAll("\u2060", "").replace(/\s+/g, " ").trim();

describe("a draft from before a document had a list of resolutions", () => {
  it("reads as it did, with what was written in each of its resolutions, its subject and elsewhere", () => {
    fc.assert(fc.property(typedCases, fc.nat(3), fc.constantFrom("open", "subject", "copy"), (one, nth, where) => {
      const mine = one.old((live) => write(live, where === "copy" ? copies(live)[nth % one.count]! : where, "own words"));
      const now = refillLive(one.now(one.list), mine)!;
      expect(now).not.toBeNull();
      valid(now);
      const plain = words(one.now(one.list));
      expect(words(now).replace(" own words", "")).toBe(plain);
      expect(words(now).includes("own words")).toBe(where !== "subject" || one.list.subject !== "");
    }), { numRuns: 300 });
  });

  it("reads as it did when somebody changed a heading or a wording in its small box, or wrote on the line of the wording", () => {
    const typed = "## ZZ FIRST\nRESOLVED one.\n\nAnd two.\n## ZZ SECOND\nRESOLVED {{more}}.";
    const at = { people: [0], solvent: "" };
    const old = (wordingLine: string) => makeResolutionCase({ list: { subject: "", items: [] }, ...at }, typed, wordingLine);
    // As the small box writes it: the value is a person's.
    const box = (live: LiveDocument, nth: number, key: string, value: string): LiveDocument => {
      const [list] = Object.keys(live.state.people).filter((one) => live.state.people[one]!.some(({ fields }) => fields.wording));
      const people = live.state.people[list!]!.map((one, i) => (i === nth ? { ...one, fields: { ...one.fields, [key]: { ...one.fields[key]!, value, source: "person" as const } } } : one));
      return withPeople(live, list!, people);
    };
    const beside = (live: LiveDocument, nth: number): LiveDocument => ({ ...live, doc: { ...live.doc, content: live.doc.content!.map((node) => (node.attrs?.id === copies(live)[nth] ? { ...node, content: node.content!.map((block, i) => (i === 1 ? { ...block, content: [...block.content!, { type: "text", text: " own words" }] } : block)) } : node)) } });
    const change = fc.record({ nth: fc.nat(1), key: fc.constantFrom("heading", "wording"), value: fc.constantFrom("ZZ Changed", "ZZ One\nZZ line") });
    fc.assert(fc.property(fc.array(change, { maxLength: 3 }), fc.option(fc.nat(1)), fc.constantFrom("{{resolution.wording}}", "That {{resolution.wording}}"), fc.boolean(), (changes, next, wordingLine, kept) => {
      const changed = changes.reduce((live, { nth, key, value }) => box(live, nth, key, value), old(wordingLine));
      const mine = next === null ? changed : beside(changed, next);
      const now = refillLive(makeResolutionCase({ list: resolutionsFromText(typed)!, ...at }, undefined, wordingLine), kept ? wordingOnly(mine) : mine)!;
      expect(now).not.toBeNull();
      valid(now);
      expect(words(now)).toBe(words(mine));
    }), { numRuns: 300 });
    // One that was emptied has the words it was typed with again: nothing prints empty.
    const emptied = refillLive(makeResolutionCase({ list: resolutionsFromText(typed)!, ...at }), wordingOnly(box(old("{{resolution.wording}}"), 0, "wording", "")))!;
    expect(words(emptied)).toContain("ZZ FIRST RESOLVED one. And two.");
  });

  it("is not joined, and so is told, when the resolution somebody wrote in is not in the list", () => {
    fc.assert(fc.property(typedCases, (one) => {
      const mine = one.old((live) => write(live, copies(live)[one.count - 1]!, "own words"));
      expect(refillLive(one.now({ subject: one.list.subject, items: one.list.items.slice(0, -1) }), mine)).toBeNull();
      // Nobody wrote in it: the resolutions are simply those of the list.
      expect(words(refillLive(one.now({ ...one.list, items: [] }), one.old((live) => live))!)).toBe(words(one.now({ ...one.list, items: [] })));
    }));
  });
});

describe("the blank resolution that stands in a document without any", () => {
  const none = { list: { subject: "", items: [] }, people: [0], solvent: "" };
  const filled = (own: TiptapNode[]): LiveDocument => {
    const live = makeResolutionCase(none);
    return { ...live, doc: { ...live.doc, content: live.doc.content!.map((node) => (node.attrs?.id === copies(live)[0] ? { ...node, content: own } : node)) } };
  };

  it("is an item of the list once somebody wrote in it, and its words stay as they stand beside another one", () => {
    expect(blankResolution(makeResolutionCase(none))).toBeNull();
    const bold: TiptapNode = { type: "paragraph", content: [{ type: "text", text: "RESOLVED boldly.", marks: [{ type: "bold" }] }] };
    fc.assert(fc.property(fc.constantFrom("ZZ MINE", ""), fc.constantFrom([line("One.")], [line("One."), bold], [bold]), (heading, body) => {
      const mine = filled([line(heading), ...body]);
      const item = blankResolution(mine)!;
      expect(item).toMatchObject({ id: "typed-1", kind: "CUSTOM", heading });
      const now = refillLive(makeResolutionCase({ ...none, list: { subject: "", items: [item, ALL_RESOLUTIONS[0]!] } }), mine)!;
      valid(now);
      expect(renderLiveHtml(now)).toContain("Clause plain for");
      expect(words(now)).toContain([heading, ...body.map((node) => node.content![0]!.text)].join(" ").trim());
      if (body.includes(bold)) expect(renderLiveHtml(now)).toMatch(/<strong[^>]*>RESOLVED boldly\./);
      // Taken out it is blank again, and Undo has it back.
      const cleared = takeBlankResolution(mine, makeResolutionCase(none));
      expect(renderLiveHtml(cleared)).toBe(renderLiveHtml(makeResolutionCase(none)));
      expect(renderLiveHtml(takeBlankResolution(cleared, mine))).toBe(renderLiveHtml(mine));
      expect(renderLiveHtml(takeBlankResolution(followResolutions(now, mine), mine))).toBe(renderLiveHtml(mine));
    }));
  });

  it("is never dropped in silence", () => {
    expect(refillLive(makeResolutionCase({ ...none, list: { subject: "", items: [ALL_RESOLUTIONS[0]!] } }), filled([line("ZZ"), line("ZZ words")]))).toBeNull();
  });
});
