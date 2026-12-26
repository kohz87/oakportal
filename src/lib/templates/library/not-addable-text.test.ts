import { describe, expect, it } from "vitest";
import { notAddableText } from "./not-addable-text";
import { sectionAddStop } from "./section-add-stop";

const text = { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "ZZ words" }] }] };
const signed = { type: "doc", content: [...text.content, { type: "oakSignature", attrs: { kind: "director" } }] };

describe("why a section can't be added yet", () => {
  it("stops old text, and a scope of work with a place to sign, and nothing else", () => {
    const stop = (more: Partial<Parameters<typeof sectionAddStop>[0]>) => sectionAddStop({ category: "clause", content: "", contentJson: text, isUsed: false, ...more });
    expect(stop({})).toBeNull();
    expect(stop({ contentJson: null, content: "<p>ZZ old words</p>" })).toBe("older");
    expect(stop({ contentJson: signed })).toBeNull();
    expect(stop({ contentJson: signed, isUsed: true })).toBe("signed");
  });

  it("names them by reason, one or several, and says nothing when all can go in", () => {
    expect(notAddableText([{ label: "ZZ A" }])).toBe("");
    expect(notAddableText([{ label: "ZZ A", stop: "older" }, { label: "ZZ B" }])).toBe("“ZZ A” holds only text from before the editor. Open it in Setup › Templates › Sections and publish it first.");
    expect(notAddableText([{ label: "ZZ A", stop: "word" }, { label: "ZZ C", stop: "word" }])).toBe("“ZZ A” and “ZZ C” are still Word files. Convert them in Setup › Templates › Sections first.");
  });
});
