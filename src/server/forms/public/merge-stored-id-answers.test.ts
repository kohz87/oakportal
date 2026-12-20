import { beforeAll, describe, expect, it } from "vitest";
import { encryptIdNumber } from "@/lib/crypto/id-number/encrypt-id-number";
import { mergeStoredIdAnswers } from "./merge-stored-id-answers";
import type { PublicFormField } from "./public-form-view";

beforeAll(() => {
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
});

const fields = [
  { key: "name", isIdNumber: false },
  { key: "nric", isIdNumber: true },
] as PublicFormField[];

describe("mergeStoredIdAnswers", () => {
  it("keeps the stored ID number when the input is left blank, decrypted for submitting", () => {
    const stored = { nric: { masked: "S••••567D", encrypted: encryptIdNumber("S1234567D") } };
    const merged = mergeStoredIdAnswers(fields, { name: "Mei Ling Tan", nric: "" }, stored);
    expect(merged).toEqual({ name: "Mei Ling Tan", nric: "S1234567D" });
  });

  it("uses a typed ID number over the stored one", () => {
    const stored = { nric: { masked: "S••••567D", encrypted: encryptIdNumber("S1234567D") } };
    expect(mergeStoredIdAnswers(fields, { nric: "T0000001J" }, stored)).toEqual({ nric: "T0000001J" });
  });
});

describe("mergeStoredIdAnswers with a repeating section", () => {
  it("leaves the ID numbers inside a section alone, so a flat stored ID is not pushed over the typed list", () => {
    const inSection = [
      { key: "dirs", type: "PAGE_BREAK", inputType: "repeat_start", isIdNumber: false },
      { key: "nric", type: "SHORT_TEXT", isIdNumber: true },
      { key: "dirs_end", type: "PAGE_BREAK", inputType: "repeat_end", isIdNumber: false },
    ] as unknown as PublicFormField[];
    const stored = { nric: { masked: "S••••567D", encrypted: encryptIdNumber("S1234567D") } };
    expect(mergeStoredIdAnswers(inSection, { nric: ["T0000001J", ""] }, stored)).toEqual({ nric: ["T0000001J", ""] });
  });
});
