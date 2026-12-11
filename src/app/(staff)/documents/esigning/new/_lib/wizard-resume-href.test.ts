import { describe, expect, it } from "vitest";
import { wizardResumeHref } from "./wizard-resume-href";

describe("wizardResumeHref", () => {
  it("reopens a draft without a back address when it came from the list", () => {
    expect(wizardResumeHref("e1", "/documents/esigning")).toBe("/documents/esigning/new?envelope=e1");
  });

  it("keeps the page the person came from", () => {
    expect(wizardResumeHref("e1", "/companies/c1?tab=signing")).toBe(
      "/documents/esigning/new?envelope=e1&back=%2Fcompanies%2Fc1%3Ftab%3Dsigning",
    );
  });
});
