import { describe, expect, it } from "vitest";
import type { FormField } from "@/generated/prisma/client";
import { respondentNameQuestions } from "./respondent-name-questions";

const field = (key: string, extra: Record<string, unknown> = {}) => ({ key, type: "SHORT_TEXT", label: key, inputType: null, options: null, validation: null, ...extra }) as unknown as FormField;

describe("respondentNameQuestions", () => {
  it("offers the questions that can name a person, with plain labels", () => {
    const fields = [
      field("name", { label: "<p>Full <b>name</b></p>" }),
      field("scan", { type: "FILE_UPLOAD" }),
      field("s", { type: "PAGE_BREAK", inputType: "repeat_start" }),
      field("member"),
      field("e", { type: "PAGE_BREAK", inputType: "repeat_end" }),
    ];
    expect(respondentNameQuestions(fields)).toEqual([{ key: "name", label: "Full name" }]);
  });

  it("marks a question that counts as an ID number, so the card can say why it cannot be chosen", () => {
    const fields = [
      field("full_name_as_per_nric_passport", { label: "Full name (as per NRIC/Passport)" }),
      field("nric_number", { label: "NRIC number" }),
      field("hidden_id", { type: "HIDDEN", options: { mapTo: "contact.idNumber" } }),
      field("id_scan", { type: "FILE_UPLOAD", options: { mapTo: "contact.idNumber" } }),
      field("s", { type: "PAGE_BREAK", inputType: "repeat_start" }),
      field("director_nric", { label: "Director NRIC" }),
      field("e", { type: "PAGE_BREAK", inputType: "repeat_end" }),
    ];
    expect(respondentNameQuestions(fields)).toEqual([
      { key: "full_name_as_per_nric_passport", label: "Full name (as per NRIC/Passport)", blocked: true },
      { key: "nric_number", label: "NRIC number", blocked: true },
    ]);
  });
});
