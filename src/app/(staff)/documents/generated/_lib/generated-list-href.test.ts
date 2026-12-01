import { describe, expect, it } from "vitest";
import { generatedListHref } from "./generated-list-href";

describe("generatedListHref", () => {
  it("omits filters that are not set", () => {
    expect(generatedListHref({ status: "all", q: "" })).toBe("/documents/generated");
    expect(generatedListHref({ status: "DRAFT", q: "tenancy" })).toBe("/documents/generated?status=DRAFT&q=tenancy");
  });

  it("keeps the batch so the list stays on one run of the wizard", () => {
    expect(generatedListHref({ status: "all", q: "", batchId: "b1" })).toBe("/documents/generated?batch=b1");
    expect(generatedListHref({ status: "DRAFT", q: "x", batchId: "b1" })).toBe("/documents/generated?status=DRAFT&q=x&batch=b1");
  });
});

