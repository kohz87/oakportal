import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { newSectionAttrs } from "../sections/new-section-attrs";
import type { TiptapNode } from "../tiptap-types";
import { findMissingNotices } from "./find-missing-notices";
import { strayLinksProblem } from "./stray-links-problem";
import { strayWithinText } from "./stray-within-text";
import { withoutOffSections } from "./without-off-sections";

const line = (text: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text }] });
const section = (id: string, use: "on" | "off" | "required", text: string): TiptapNode => ({ type: "oakSection", attrs: { ...newSectionAttrs(id, "ZZ " + id, "on"), use }, content: [line(text)] });
// Every way the code of a section can be typed by hand.
const CODES = ["{{> zz-name}}", "{{>zz-name}}", "{{ > zz-name }}", "{{~> zz-name}}", "{{> zz-name~}}", "{{&gt; zz-name}}", "{{> {{company.name}} }}", "{\u{2060}{> zz-name}}"];

describe("a link that can't print", () => {
  it("stops a template exactly when a section that is on holds it, however its code is written", () => {
    fc.assert(
      fc.property(fc.array(fc.record({ use: fc.constantFrom("on", "off", "required"), code: fc.option(fc.constantFrom(...CODES), { nil: null }) }), { minLength: 1, maxLength: 5 }), (parts) => {
        const doc: TiptapNode = { type: "doc", content: parts.map(({ use, code }, i) => section("s" + i, use, "ZZ words " + (code ?? "") + " after")) };
        const first = parts.findIndex(({ use, code }) => use !== "off" && code !== null);
        const problem = strayLinksProblem(doc);
        if (first < 0) expect(problem).toBeNull();
        else expect(problem).toContain("“ZZ s" + first + "”");
      }),
    );
  });

  it("in a section that is off counts once somebody turns that on for a document", () => {
    fc.assert(
      fc.property(fc.array(fc.tuple(fc.constantFrom("on", "off", "required"), fc.constantFrom(true, false, undefined)), { minLength: 1, maxLength: 5 }), (parts) => {
        const doc: TiptapNode = { type: "doc", content: parts.map(([use], i) => section("s" + i, use, "ZZ" + i + ";")) };
        const ticks = Object.fromEntries(parts.flatMap(([, tick], i) => (tick === undefined ? [] : [["s" + i, tick]])));
        const left = JSON.stringify(withoutOffSections(doc, ticks));
        parts.forEach(([use, tick], i) => expect(left.includes("ZZ" + i + ";"), use + " " + tick).toBe(use === "required" || (tick ?? use === "on")));
      }),
    );
  });

  it("is found in the text of a made draft, however it is written, and never over two paragraphs", () => {
    for (const code of CODES.map((one) => one.replace(/[>]/g, "&gt;").replace("&&gt;gt;", "&amp;gt;"))) expect(findMissingNotices("<p>ZZ before</p><p>" + code + "</p>"), code).toHaveLength(1);
    expect(findMissingNotices("<p>ZZ {{</p><p>&gt; zz-name}}</p>")).toEqual([]);
    expect(findMissingNotices("<style>p{{&gt; zz}}</style><p>ZZ</p>")).toEqual([]);
  });

  it("is said with the section of the library that holds it and the way there", () => {
    expect(strayWithinText("ZZ Outer", ["ZZ Inner"])).toBe("in the library's section “ZZ Outer”, “ZZ Inner” stands where no section can print. Open “ZZ Outer” in Setup › Templates › Sections, put it on a line of its own there, or take it out.");
    expect(strayWithinText("ZZ Outer", ["ZZ A", "ZZ B"])).toContain("“ZZ B” stand where no section can print. Open “ZZ Outer” in Setup › Templates › Sections, put them on a line of their own");
  });
});
