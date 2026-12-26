import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { SECTION_REPEATS, SECTION_USES } from "@/lib/templates/sections/oak-node-schemas";
import { sectionNodeSchema } from "@/lib/templates/sections/sectioned-doc-schema";
import { OFFICER_POSTS } from "@/lib/templates/repeats/officer-posts";
import { kindOfCategory } from "./kind-of-category";
import { libraryLink } from "./library-link";
import { librarySectionNode } from "./library-section-node";
import { readSectionSettings } from "./read-section-settings";
import { SECTION_KINDS } from "./section-kinds";
import { sectionSettingsSchema } from "./section-settings-schema";
import { sectionSettingsToStore } from "./section-settings-to-store";

const categories = Object.values(SECTION_KINDS).map((one) => one.category);
const category = fc.constantFrom(...categories);
const some = fc.record(
  {
    use: fc.constantFrom(...SECTION_USES),
    numbered: fc.boolean(),
    numberStop: fc.boolean(),
    pageBreakBefore: fc.boolean(),
    repeat: fc.option(fc.constantFrom(...SECTION_REPEATS), { nil: null }),
    posts: fc.option(fc.uniqueArray(fc.constantFrom(...OFFICER_POSTS), { minLength: 1 }), { nil: null }),
  },
  { requiredKeys: [] },
);

describe("the settings of a library section", () => {
  it("mean what they meant before there were any when nothing is stored", () => {
    for (const empty of [null, undefined, {}, "x", 3, []]) {
      expect(readSectionSettings(empty, "OTHER")).toEqual({ use: "on", numbered: false, numberStop: false, pageBreakBefore: false, repeat: null, posts: null });
      expect(readSectionSettings(empty, "AGREEMENT").numbered).toBe(false);
      expect(readSectionSettings(empty, "RESOLUTION")).toMatchObject({ use: "on", numbered: true, numberStop: true });
    }
  });

  it("each category has one kind and each kind one category", () => {
    for (const [kind, { category: stored }] of Object.entries(SECTION_KINDS)) expect(kindOfCategory(stored)).toBe(kind);
    expect(new Set(categories).size).toBe(categories.length);
    expect(kindOfCategory("SOMETHING_NEW")).toBe("ordinary");
  });

  it("are read back as they were stored, and stored only where they differ", () => {
    fc.assert(
      fc.property(some, category, (settings, of) => {
        const read = readSectionSettings(settings, of);
        const stored = sectionSettingsToStore(read, of);
        expect(readSectionSettings(stored, of)).toEqual(read);
        if (stored) {
          expect(sectionSettingsSchema.safeParse(stored).success).toBe(true);
          expect(stored).not.toEqual({});
        } else expect(read).toEqual(readSectionSettings(null, of));
      }),
    );
  });

  it("never throw on anything a database could hold, and spoil no other setting", () => {
    fc.assert(
      fc.property(fc.jsonValue(), some, category, (junk, settings, of) => {
        readSectionSettings(junk, of);
        expect(readSectionSettings({ ...settings, use: junk, other: junk }, of)).toEqual({ ...readSectionSettings(settings, of), use: SECTION_USES.find((use) => use === junk) ?? "on" });
      }),
    );
  });

  it("make a section a template can store, linked to the library", () => {
    fc.assert(
      fc.property(some, category, fc.option(fc.constantFrom("ZZ HEADING", "ZZ Bank account"), { nil: null }), fc.string({ maxLength: 300 }).filter((s) => !s.includes("\0")), (settings, of, heading, label) => {
        const read = readSectionSettings(settings, of);
        const node = librarySectionNode({ name: "zz_bank", label, heading, settings: read }, "s1");
        expect(libraryLink(node, () => heading)).toBe("zz_bank");
        // A line of the template's own above the link is its own wording.
        const own = { ...node, content: [{ type: "paragraph", content: [{ type: "text", text: "ZZ own words" }] }, node.content!.at(-1)!] };
        expect([libraryLink(own, () => heading), libraryLink(own)]).toEqual([null, null]);
        // A section of a template says nothing about the full stop when its number has none.
        expect(readSectionSettings({ ...node.attrs, numberStop: node.attrs.numberStop ?? false }, of)).toEqual(read);
        const parsed = sectionNodeSchema.safeParse(node);
        if (label.isWellFormed()) expect(parsed.error?.issues ?? []).toEqual([]);
      }),
    );
  });
});
