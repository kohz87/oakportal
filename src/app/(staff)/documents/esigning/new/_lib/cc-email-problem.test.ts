import { describe, expect, it } from "vitest";
import { ccEmailProblem } from "./cc-email-problem";

describe("ccEmailProblem", () => {
  it("asks for an address when the box is empty", () => {
    expect(ccEmailProblem("   ", [])).toMatch(/Enter an email address/);
  });
  it("says a bad address is not one", () => {
    expect(ccEmailProblem("not-an-email", [])).toMatch(/does not look like an email address/);
  });
  it("refuses a repeat, whatever its capitals", () => {
    expect(ccEmailProblem("Meiling@Example.com", ["meiling@example.com"])).toMatch(/already in the CC list/);
  });
  it("lets a new address through", () => {
    expect(ccEmailProblem("meiling@example.com", ["other@example.com"])).toBeNull();
  });
});
