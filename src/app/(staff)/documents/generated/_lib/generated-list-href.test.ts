import { describe, expect, it } from "vitest";
import { generatedListHref } from "./generated-list-href";

describe("generatedListHref", () => {
  it("omits filters that are not set", () => {
    expect(generatedListHref({ status: "all", q: "" })).toBe("/documents/generated");
    expect(generatedListHref({ status: "DRAFT", q: "tenancy" })).toBe("/documents/generated?status=DRAFT&q=tenancy");
  });
});

