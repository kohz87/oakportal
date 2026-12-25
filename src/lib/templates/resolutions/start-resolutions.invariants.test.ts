import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { blockText } from "@/lib/templates/block-text";
import { decideSections } from "@/lib/templates/sections/decide-sections";
import { listSections } from "@/lib/templates/sections/list-sections";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import { composeResolutions } from "./compose-resolutions";
import { readResolutionPreset } from "./read-resolution-preset";
import { startResolutions } from "./start-resolutions";

const PRESET = { subject: "ZZ Preset subject", sections: [{ id: "one", kind: "CUSTOM", heading: "ZZ PRESET", body: "ZZ preset body" }] };
const words = (text: string) => text.replaceAll("\u2060", "").replaceAll("#", "").split(/\s+/).filter(Boolean).sort();
const line = fc.oneof(fc.string({ unit: fc.constantFrom("a", "b", "#", " ", "{", "}", ".") }), fc.constantFrom("## HEADING", "##", "RESOLVED so."));

describe("the resolutions a document starts with", () => {
  it("whatever text was typed for them, every word of it is in them and never the template's own", () => {
    fc.assert(fc.property(fc.array(line, { minLength: 1, maxLength: 6 }).map((lines) => lines.join("\n")), (text) => {
      const { subject, items } = startResolutions({ text, preset: PRESET });
      if (text.trim() === "") {
        expect(subject).toBe(PRESET.subject);
        return;
      }
      expect(items.length).toBeGreaterThan(0);
      expect(words([subject, ...items.flatMap((item) => [item.heading, item.kind === "CUSTOM" ? item.body : "a clause"])].join("\n"))).toEqual(words(text));
    }), { numRuns: 500 });
  });

  it("keep a stored one that cannot be read, so that it is told and never missing in silence", () => {
    const stored = { subject: null, sections: [{ id: "a", kind: "TABLE", heading: "ZZ OTHER" }, { id: "b", kind: "PARTIAL", heading: "ZZ NO CLAUSE", partialId: null }, "broken", { id: "c", kind: "CUSTOM", heading: "ZZ OWN", body: "ZZ" }] };
    expect(readResolutionPreset(stored)!.items.map(({ kind, heading }) => [kind, heading])).toEqual([["PARTIAL", "ZZ OTHER"], ["PARTIAL", "ZZ NO CLAUSE"], ["PARTIAL", ""], ["CUSTOM", "ZZ OWN"]]);
    expect(readResolutionPreset({ subject: "", sections: [] })).toBeNull();
    expect(readResolutionPreset(null)).toBeNull();
  });

  it("print when they are on, also where the place for them is off by default", () => {
    const slot = { type: "oakSection", attrs: { ...newSectionAttrs("slot", "ZZ", "off"), repeat: "resolutions" }, content: [{ type: "paragraph", content: [{ type: "text", text: "{{resolution.wording}}" }] }] };
    const { doc, off } = composeResolutions({ type: "doc", content: [slot] }, { subject: "", items: [{ id: "a", kind: "CUSTOM", heading: "", body: "ZZ on" }, { id: "b", kind: "CUSTOM", heading: "", body: "ZZ off", on: false }] }, new Map());
    const sections = listSections(doc);
    const decided = decideSections(sections, { person: Object.fromEntries(off.map((id) => [id, false])), values: {} });
    expect(sections.filter((_, at) => decided[at]!.on).map((node) => node.content!.map(blockText).join())).toEqual(["ZZ on"]);
  });
});
