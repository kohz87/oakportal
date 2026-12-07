import { describe, expect, it } from "vitest";
import { extractPlaceholders } from "./extract-placeholders";

describe("extractPlaceholders", () => {
  it("finds field and partial tokens without repeats", () => {
    const refs = extractPlaceholders("{{company.name}} {{company.name}} {{> sow}} {{#each officers as officer}}");
    expect(refs).toEqual([
      { type: "partial", key: "sow" },
      { type: "field", key: "company.name" },
    ]);
  });
});
