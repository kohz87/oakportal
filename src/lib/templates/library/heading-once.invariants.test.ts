import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { linkNodes } from "@/components/editor/link-nodes";
import { clauseLine } from "@/lib/templates/clause-line";
import { renderTemplateBody } from "@/lib/templates/render-template-body";
import { composeResolutions } from "@/lib/templates/resolutions/compose-resolutions";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { librarySectionNode } from "./library-section-node";
import { newLibrarySection } from "./new-library-section";
import { ownCopyOf } from "./own-copy-of";
import { readSectionSettings } from "./read-section-settings";
import { SECTION_KINDS } from "./section-kinds";
import { splitHeading } from "./split-heading";

const para = (text: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text }] });
const doc = (content: readonly TiptapNode[]): TiptapNode => ({ type: "doc", content: [...content] });
const word = fc.constantFrom("bank", "Account", "notice", "of", "Lodgement", "straße", "O’Neil");
const name = fc.array(word, { minLength: 1, maxLength: 4 }).map((words) => "ZZhead " + words.join(" "));
const wording = fc.array(fc.constantFrom("that an account be opened.", "that {{company.name}} signs.", "and so on."), { minLength: 1, maxLength: 3 });
const slot: TiptapNode = { type: "oakSection", attrs: { ...newSectionAttrs("slot", "R", "required"), repeat: "resolutions", numbered: true, numberStop: true }, content: [para("{{resolution.heading}}"), para("{{resolution.wording}}")] };

// What stands on the paper of a template, line by line.
const printed = (template: TiptapNode, partials: ReadonlyMap<string, TiptapNode>) =>
  renderTemplateBody(template, { company: { name: "ZZ Kopi" } }, new Map(partials), "preview").replace(/&nbsp;/g, " ").split(/<\/p>/).map((line) => line.replace(/<[^>]+>/g, "").trim()).filter(Boolean);
const headings = (lines: readonly string[]) => lines.filter((line) => /zzhead/i.test(line)).length;

// Every way a section of the library comes into a template or a document.
function ways(label: string, header: string | null, body: TiptapNode): Record<string, string[]> {
  const partials = new Map([["zz_one", body]]);
  const node = librarySectionNode({ name: "zz_one", label, heading: header, settings: readSectionSettings(null, "RESOLUTION") }, "s1");
  const item = { id: "a", kind: "PARTIAL" as const, heading: header ?? label, partialId: "p1" };
  const made = composeResolutions(doc([slot]), { subject: "", items: [item] }, new Map([["p1", { id: "p1", name: label, doc: body, placeholders: [] }]]));
  const linked = linkNodes({ name: "zz_one", label, heading: header }) as TiptapNode[];
  return {
    "Add section": printed(doc([node]), partials),
    "a copy of its own": printed(doc([{ ...node, content: ownCopyOf(node.content ?? [], partials) }]), new Map()),
    "a standard resolution": printed(made.doc, made.partials),
    "From the library, in the text": printed(doc(linked), partials),
    "inside another section": printed(doc([clauseLine("zz_outer")]), new Map([...partials, ["zz_outer", doc(linked)]])),
  };
}

describe("the heading of a numbered section", () => {
  it("prints exactly once by every way a section made with Add section can be added", () => {
    fc.assert(
      fc.property(name, wording, fc.boolean(), (label, lines, typed) => {
        // Somebody may type the heading over the wording too.
        const { header, doc: body } = newLibrarySection({ name: label, category: SECTION_KINDS.resolution.category, wording: [...(typed ? [label.toUpperCase()] : []), ...lines].join("\n") });
        expect(header).not.toBeNull();
        for (const [way, paper] of Object.entries(ways(label, header, body))) expect([way, headings(paper), paper.length]).toEqual([way, 1, lines.length + 1]);
      }),
    );
  });

  it("prints exactly once by every way after a section of a template was saved to the library, and that template prints as before", () => {
    const marks = fc.constantFrom<NonNullable<TiptapNode["marks"]>[]>([], [{ type: "bold" }]);
    fc.assert(
      fc.property(name, wording, marks, fc.boolean(), fc.boolean(), (label, lines, bold, capitals, blank) => {
        const heading: TiptapNode = { type: "paragraph", content: [{ type: "text", text: capitals ? label.toUpperCase() : label, marks: bold }] };
        const blocks = [...(blank ? [{ type: "paragraph" }] : []), heading, ...lines.map(para)];
        const attrs = { ...newSectionAttrs("s1", label, "on"), numbered: true };
        const { header, body, above } = splitHeading(blocks, label);
        const own = printed(doc([{ type: "oakSection", attrs, content: blocks }]), new Map());
        expect(printed(doc([{ type: "oakSection", attrs, content: [...above, clauseLine("zz_one")] }]), new Map([["zz_one", doc(body)]]))).toEqual(own);
        for (const [way, paper] of Object.entries(ways(label, header, doc(body)))) expect([way, headings(paper)]).toEqual([way, 1]);
      }),
    );
  });

  it("leaves wording that starts with no heading as it is", () => {
    for (const blocks of [[para("that an account be opened."), para("And more.")], [para("ZZ BANK")], [para("OPENING OF {{company.name}}"), para("that.")], []]) expect(splitHeading(blocks, "Bank")).toEqual({ header: null, above: [], body: blocks });
    expect(newLibrarySection({ name: "ZZ Note", category: "OTHER", wording: "ZZ NOTE\nKept." })).toEqual({ header: null, doc: expect.objectContaining({ content: [expect.anything(), expect.anything()] }) });
  });
});
