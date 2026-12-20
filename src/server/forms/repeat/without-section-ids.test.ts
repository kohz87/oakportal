import { describe, expect, it } from "vitest";
import { readRepeatSections } from "./read-repeat-sections";
import { withoutSectionIds } from "./without-section-ids";

const row = (key: string, type = "SHORT_TEXT", inputType: string | null = null) => ({ key, type, inputType });
const section = readRepeatSections([row("rep", "PAGE_BREAK", "repeat_start"), row("name"), row("nric"), row("end", "PAGE_BREAK", "repeat_end")])[0]!;

describe("withoutSectionIds", () => {
  it("turns each saved ID number into the asked-again marker and keeps everything else, without changing the input", () => {
    const stored = { name: ["Ann", "Bo"], nric: [{ masked: "S••••567D", encrypted: "v1:x" }, ""], other: "kept" };
    expect(withoutSectionIds(stored, section)).toEqual({ name: ["Ann", "Bo"], nric: [expect.objectContaining({ cleared: true }), ""], other: "kept" });
    expect(stored.nric).toHaveLength(2);
  });

  it("marks every entry the posted page showed when the page showed saved IDs, even one the draft no longer holds", () => {
    const idSection = readRepeatSections([{ key: "rep", type: "PAGE_BREAK", inputType: "repeat_start" }, { key: "nric", type: "SHORT_TEXT", isIdNumber: true }, { key: "end", type: "PAGE_BREAK", inputType: "repeat_end" }] as never)[0]!;
    const out = withoutSectionIds({ nric: [{ masked: "S••••", encrypted: "x" }] }, idSection, 3, true);
    expect(out.nric).toEqual([expect.objectContaining({ cleared: true }), expect.objectContaining({ cleared: true }), expect.objectContaining({ cleared: true })]);
    // The draft holds no ID at all (the only person with one was removed elsewhere): the page still asks again.
    expect((withoutSectionIds({}, idSection, 2, true).nric as unknown[]).length).toBe(2);
    // A page that showed no saved ID asks nothing more than what the draft holds.
    expect(withoutSectionIds({}, idSection, 2, false).nric).toBeUndefined();
  });
});
