import { describe, expect, it } from "vitest";
import { idStamp } from "./id-stamp";
import { readRepeatSections } from "./read-repeat-sections";

const fields = [
  { key: "dirs", type: "PAGE_BREAK", inputType: "repeat_start" },
  { key: "name", type: "SHORT_TEXT" },
  { key: "nric", type: "SHORT_TEXT" },
  { key: "dirs_end", type: "PAGE_BREAK", inputType: "repeat_end" },
];
const section = readRepeatSections(fields)[0]!;
const slot = (text: string) => ({ masked: "S••••", encrypted: text });

describe("idStamp", () => {
  it("is empty when no ID is saved", () => {
    expect(idStamp(section, { name: ["Ann"], nric: [""] })).toBe("");
    expect(idStamp(section, {})).toBe("");
  });
  it("changes when an entry is removed, even if one is added back so the count is the same", () => {
    const three = idStamp(section, { nric: [slot("a"), slot("b"), slot("c")] });
    const two = idStamp(section, { nric: [slot("b"), slot("c")] });
    const again = idStamp(section, { nric: [slot("b"), slot("c"), ""] });
    expect(new Set([three, two]).size).toBe(2);
    // An entry added at the end holds no ID, so Add pressed twice does not look like an out of date page.
    expect(again).toBe(two);
    // Remove then Add differs from a page that still shows the removed person.
    expect(again).not.toBe(three);
  });
  it("is the same for the same saved IDs and never holds the encrypted text", () => {
    const stored = { nric: [slot("secret-text-1"), ""] };
    expect(idStamp(section, stored)).toBe(idStamp(section, { ...stored, name: ["Other"] }));
    expect(idStamp(section, stored)).not.toContain("secret");
  });
});
