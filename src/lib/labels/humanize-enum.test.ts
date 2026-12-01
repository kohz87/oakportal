import { describe, expect, it } from "vitest";
import { humanizeEnum } from "./humanize-enum";

describe("humanizeEnum", () => {
  it("turns enum values into sentence case", () => {
    expect(humanizeEnum("PRIVATE_LIMITED")).toBe("Private limited");
    expect(humanizeEnum("COMPANY_OFFICER_ADDED")).toBe("Company officer added");
  });
  it("keeps known acronyms upper case", () => {
    expect(humanizeEnum("CEO")).toBe("CEO");
    expect(humanizeEnum("NRIC")).toBe("NRIC");
  });
  it("keeps filing and form names right", () => {
    expect(humanizeEnum("CPF_SUBMISSION")).toBe("CPF submission");
    expect(humanizeEnum("IR8A")).toBe("IR8A");
  });
  it("reads blank values as not set", () => {
    expect(humanizeEnum(null)).toBe("Not set");
    expect(humanizeEnum(undefined)).toBe("Not set");
    expect(humanizeEnum("")).toBe("Not set");
  });
});
