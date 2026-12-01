import { describe, expect, it } from "vitest";
import { givenCompanyName } from "./given-company-name";

const fields = [
  { key: "name", options: { mapTo: "company.name" } },
  { key: "other", options: {} },
];

describe("givenCompanyName", () => {
  it("reads the answer to the question mapped to the company name", () => {
    expect(givenCompanyName(fields, { name: "  Kopi Lane Holdings Pte. Ltd. ", other: "x" })).toBe("Kopi Lane Holdings Pte. Ltd.");
  });
  it("is null when there is no such question, no answer or no answers", () => {
    expect(givenCompanyName([fields[1]!], { other: "x" })).toBeNull();
    expect(givenCompanyName(fields, { name: "  " })).toBeNull();
    expect(givenCompanyName(fields, null)).toBeNull();
    expect(givenCompanyName(fields, [])).toBeNull();
  });
});
