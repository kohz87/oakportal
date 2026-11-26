import { describe, expect, it } from "vitest";
import { omitIdNumberAnswers } from "./omit-id-number-answers";
import type { PublicFormField } from "./public-form-view";

const fields = [
  { key: "name", isIdNumber: false },
  { key: "nric", isIdNumber: true },
] as PublicFormField[];

describe("omitIdNumberAnswers", () => {
  it("drops ID-number answers and keeps the rest", () => {
    const answers = { name: "Mei Ling Tan", nric: { masked: "S••••567D", encrypted: "v1:x" } };
    expect(omitIdNumberAnswers(fields, answers)).toEqual({ name: "Mei Ling Tan" });
  });
});
