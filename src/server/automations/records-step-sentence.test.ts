import { describe, expect, it } from "vitest";
import { recordStepSentence } from "./records-step-sentence";

// "What this will do" for the record steps: plain words, and the auto-apply warning only when it is on.
describe("recordStepSentence", () => {
  it("says how the contact is matched and what happens when none matches", () => {
    expect(recordStepSentence("UPDATE_RECORDS_FROM_RESPONSE", { contactMatch: "email", proposeNewContact: true, companyFrom: "draft" })).toBe(
      "Then link the response to the one contact with the same email in intake, when exactly one matches. When none matches, propose a new contact for a person to accept. The company is the one the response was started from.",
    );
  });

  it("names the ID number when it is used, and the answer for the company", () => {
    const sentence = recordStepSentence("UPDATE_RECORDS_FROM_RESPONSE", { contactMatch: "email_or_id", companyFrom: "answer:company_uen" });
    expect(sentence).toContain("same email or ID number");
    expect(sentence).toContain("the answer to company_uen");
  });

  it("adds the auto-apply sentence only when it is on", () => {
    expect(recordStepSentence("UPDATE_RECORDS_FROM_RESPONSE", { autoApply: "off" })).not.toContain("without a person checking");
    expect(recordStepSentence("UPDATE_RECORDS_FROM_RESPONSE", { autoApply: "fill_blank" })).toContain("An empty nationality, address, industry code or registration date is filled in without a person checking");
  });

  it("lists the company fields a signing suggests, in plain words", () => {
    const sentence = recordStepSentence("PROPOSE_COMPANY_UPDATE", {
      fields: [
        { companyField: "company.primarySsicCode", source: "const:62010" },
        { companyField: "company.incorporationDate", source: "event:completedAt" },
      ],
    });
    expect(sentence).toBe(
      "Then suggest new values for the company from this signing (main industry code, incorporation date). A person checks each one in intake.",
    );
  });
});
