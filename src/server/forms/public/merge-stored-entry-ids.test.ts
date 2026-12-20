import { beforeAll, describe, expect, it } from "vitest";
import { encryptIdNumber } from "@/lib/crypto/id-number/encrypt-id-number";
import { mergeStoredEntryIds } from "./merge-stored-entry-ids";
import type { PublicFormField } from "./public-form-view";

beforeAll(() => {
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
});

const fields = [
  { key: "rep", type: "PAGE_BREAK", inputType: "repeat_start" },
  { key: "name", type: "SHORT_TEXT", isIdNumber: false },
  { key: "nric", type: "SHORT_TEXT", isIdNumber: true },
  { key: "rep_end", type: "PAGE_BREAK", inputType: "repeat_end" },
] as PublicFormField[];

describe("mergeStoredEntryIds", () => {
  it("restores blank slots from stored encrypted entries and keeps typed slots", () => {
    const stored = {
      nric: [
        { masked: "S••••567D", encrypted: encryptIdNumber("S1234567D") },
        { masked: "T••••01J", encrypted: encryptIdNumber("T0000001J") },
      ],
    };
    const submitted = { name: ["Ann", "Bo", "Cy"], nric: ["", "G7654321K", ""] };
    expect(mergeStoredEntryIds(fields, submitted, stored)).toEqual({
      name: ["Ann", "Bo", "Cy"],
      nric: ["S1234567D", "G7654321K", ""],
    });
  });

  it("handles a section absent from submitted and ignores decrypt failures", () => {
    const stored = {
      name: ["Ann", "Bo"],
      nric: [
        { masked: "S••••567D", encrypted: encryptIdNumber("S1234567D") },
        { masked: "bad", encrypted: "corrupt-payload" },
      ],
    };
    expect(mergeStoredEntryIds(fields, { other: "kept" }, stored)).toEqual({
      other: "kept",
      nric: ["S1234567D", ""],
    });
  });

  it("returns a copy untouched when stored is null", () => {
    const submitted = { name: ["Ann"], nric: [""] };
    const merged = mergeStoredEntryIds(fields, submitted, null);
    expect(merged).toEqual(submitted);
    expect(merged).not.toBe(submitted);
  });
});
