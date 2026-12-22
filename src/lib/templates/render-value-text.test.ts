import { describe, expect, it } from "vitest";
import { renderTemplateBody } from "./render-template-body";
import { fieldsBySection } from "./sections/fields-by-section";
import { newSectionAttrs } from "./sections/new-section-attrs";

const print = (...content: object[]) => renderTemplateBody({ type: "doc", content: [{ type: "paragraph", content }] } as never, { firm: { name: "ZZ Pte. Ltd." }, company: { address: { letter: "1 ZZ Road\nSingapore <1>" } } }, new Map(), "preview");
const text = (value: string, ...marks: string[]) => ({ type: "text", text: value, ...(marks.length ? { marks: marks.map((type) => ({ type })) } : {}) });

describe("a printed value", () => {
  it("keeps one full stop when the sentence's own is set differently", () => {
    expect(print(text("{{firm.name}}", "bold"), text(". Next"))).toBe("<p><strong>ZZ Pte. Ltd</strong>. Next</p>");
    expect(print(text("{{firm.name}}", "bold"), text(" and"))).toBe("<p><strong>ZZ Pte. Ltd.</strong> and</p>");
    expect(print(text("{{firm.name}}"), { type: "hardBreak" }, text(". x"))).toContain("Ltd.<br");
  });

  it("keeps the lines of an address, and stays escaped", () => {
    expect(print(text("{{company.address.letter}}"))).toBe("<p>1 ZZ Road<br>Singapore &lt;1&gt;</p>");
  });
});

describe("the questions of a repeated section", () => {
  it("leave out what its own list fills, and only that", () => {
    const section = { type: "oakSection", attrs: { ...newSectionAttrs("s1", "ZZ", "required"), repeat: "directors" }, content: [{ type: "paragraph", content: [text("{{director.name}} {{shareholder.name}} {{custom.place}}")] }] };
    expect(fieldsBySection({ type: "doc", content: [section] } as never).map((use) => use.key)).toEqual(["shareholder.name", "custom.place"]);
  });
});
