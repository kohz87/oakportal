import { describe, expect, it } from "vitest";
import { answerDisplay } from "./answer-display";

describe("answerDisplay", () => {
  it("shows a day in the app format", () => {
    expect(answerDisplay("2005-05-12")).toBe("12 May 2005");
    expect(answerDisplay("2027-12-31")).toBe("31 Dec 2027");
  });
  it("shows a stored code as words only for choice, dropdown and hidden fields", () => {
    expect(answerDisplay("exempt_private_limited", { type: "DROPDOWN" })).toBe("Exempt private limited");
    expect(answerDisplay("acra_model_at_adoption", { type: "SINGLE_CHOICE" })).toBe("ACRA model at adoption");
    expect(answerDisplay("firm_service", { type: "HIDDEN" })).toBe("Firm service");
  });
  it("leaves typed text alone, even when it looks like a code", () => {
    expect(answerDisplay("my_login_name", { type: "SHORT_TEXT" })).toBe("my_login_name");
    expect(answerDisplay("my_login_name")).toBe("my_login_name");
  });
  it("leaves ordinary text, masks and files as they were", () => {
    expect(answerDisplay("Mei Ling Tan")).toBe("Mei Ling Tan");
    expect(answerDisplay("not_a-real day")).toBe("not_a-real day");
    expect(answerDisplay({ masked: "S****567A" })).toBe("S****567A");
    expect(answerDisplay([{}, {}])).toBe("2 files");
    expect(answerDisplay(null)).toBe("");
  });
});
