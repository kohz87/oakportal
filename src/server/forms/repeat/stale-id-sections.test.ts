import { describe, expect, it } from "vitest";
import { idStamp } from "./id-stamp";
import { readRepeatSections } from "./read-repeat-sections";
import { staleIdSections } from "./stale-id-sections";

const fields = [
  { key: "dirs", type: "PAGE_BREAK", inputType: "repeat_start" },
  { key: "nric", type: "SHORT_TEXT" },
  { key: "dirs_end", type: "PAGE_BREAK", inputType: "repeat_end" },
];
const stored = { nric: [{ masked: "S••••", encrypted: "x" }] };

describe("staleIdSections", () => {
  it("names the section whose posted stamp differs from the stored answers", () => {
    expect(staleIdSections(fields, stored, { dirs: "old" }).map((section) => section.start.key)).toEqual(["dirs"]);
  });
  it("does not check a section when the post carries no stamp, or when the stamp matches", () => {
    expect(staleIdSections(fields, stored, undefined)).toEqual([]);
    expect(staleIdSections(fields, stored, {})).toEqual([]);
    expect(staleIdSections(fields, stored, { dirs: idStamp(readRepeatSections(fields)[0]!, stored) })).toEqual([]);
  });
});
