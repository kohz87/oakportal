import { describe, expect, it } from "vitest";
import type { TiptapNode } from "../tiptap-types";
import { findMissingNotices } from "./find-missing-notices";
import { missingSectionKeys } from "./missing-section-keys";
import { missingSectionsText } from "./missing-sections-text";
import { restoredText } from "./restored-text";
import { undoneText } from "./undone-text";

const doc = (...lines: string[]): TiptapNode => ({ type: "doc", content: lines.map((text) => ({ type: "paragraph", content: [{ type: "text", text }] })) });

describe("sections that are missing", () => {
  it("finds what a text prints and is not there, however deep, each once, and ends where two print each other", () => {
    const sections = new Map([["foot", doc("{{> inner}} {{> gone}}")], ["inner", doc("{{> foot}} {{> lost}}")]]);
    expect(missingSectionKeys(doc("{{> foot}}", "{{> gone}}"), sections).sort()).toEqual(["gone", "lost"]);
    expect(missingSectionKeys(doc("Dear {{company.name}}"), sections)).toEqual([]);
  });

  it("says by name why a document cannot be made, a sentence for each reason", () => {
    expect(missingSectionsText("ZZ Letter", [{ name: "ZZ Foot", why: "bin" }])).toBe("ZZ Letter cannot be made: its section “ZZ Foot” is in the recycle bin. Restore it there, or take it out of the template.");
    expect(missingSectionsText("ZZ Letter", [{ name: "ZZ A", why: "bin" }, { name: "ZZ B", why: "bin" }, { name: "c", why: "gone" }])).toBe(
      "ZZ Letter cannot be made: its sections “ZZ A” and “ZZ B” are in the recycle bin. Restore them there, or take them out of the template. ZZ Letter cannot be made: its section “c” is not there any more. Take it out of the template.",
    );
  });

  it("reads the notice from the words of a document, also with marks in it, and not from anything else", () => {
    expect(findMissingNotices("<p>[missing partial: foot]</p><p>[missing <em>partial</em>: in-ner] [missing section: foot]</p>")).toEqual([{ key: "foot", text: "[missing partial: foot]" }, { key: "in-ner", text: "[missing partial: in-ner]" }]);
    // As documents say it now, and as those made before 26 Dec 2026 do.
    expect(findMissingNotices("<p>[missing section: foot] [missing partial: head]</p>")).toEqual([{ key: "foot", text: "[missing section: foot]" }, { key: "head", text: "[missing partial: head]" }]);
    expect(findMissingNotices("<p>The missing partial payment: foot</p>")).toEqual([]);
    expect(findMissingNotices("")).toEqual([]);
  });

  it("says what came back with a template, and what could not", () => {
    expect(restoredText({ sections: [], missing: [] })).toBe("");
    expect(restoredText({ sections: ["ZZ Foot"], missing: [] })).toBe("Its section ZZ Foot came back too.");
    expect(restoredText({ sections: ["ZZ A", "ZZ B"], missing: ["c"] })).toBe("Its sections ZZ A and ZZ B came back too. c, which it prints, could not be brought back. No document can be made until it is restored or taken out.");
    expect(undoneText({ templates: 2, sections: 1 })).toBe("Restored 2 templates and 1 section");
    expect(undoneText({ templates: 2, sections: 1, missing: ["c", "d"] })).toBe("Restored 2 templates and 1 section. c and d, which it prints, could not be brought back. No document can be made until they are restored or taken out.");
  });
});
