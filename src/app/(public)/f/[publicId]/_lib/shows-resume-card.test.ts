import { describe, expect, it } from "vitest";
import { FORM_NOTICE_CODES } from "@/server/forms/public/form-notice-code";
import { showsResumeCard } from "./shows-resume-card";

describe("showsResumeCard", () => {
  it("shows the link after saving and after every outcome of emailing it, including the email limit", () => {
    for (const code of ["saved", "saved-invalid", "draft-emailed", "draft-email-invalid", "draft-email-failed", "draft-email-rate"] as const) {
      expect(showsResumeCard(code)).toBe(true);
    }
  });
  it("does not show it for other notices or none", () => {
    expect(showsResumeCard(null)).toBe(false);
    for (const code of FORM_NOTICE_CODES.filter((code) => !code.startsWith("draft-email") && !code.startsWith("saved"))) expect(showsResumeCard(code)).toBe(false);
  });
});
