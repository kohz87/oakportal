import { describe, expect, it } from "vitest";
import { buildStageOutcome } from "./build-stage-outcome";

describe("buildStageOutcome", () => {
  it("links a company outcome to the company id", () => {
    expect(buildStageOutcome("COMPANY", "c1")).toEqual({ type: "COMPANY", companyId: "c1" });
  });

  it("links a document outcome to the generated document id", () => {
    expect(buildStageOutcome("GENERATED_DOCUMENT", "d9")).toEqual({ type: "GENERATED_DOCUMENT", generatedDocumentId: "d9" });
  });

  it("passes an unknown type through so the service can reject it", () => {
    expect(buildStageOutcome("OTHER", "x")).toEqual({ type: "OTHER" });
  });
});
