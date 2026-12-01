import { describe, expect, it } from "vitest";
import { generatedBlockedReason } from "./generated-blocked-reason";

describe("generatedBlockedReason", () => {
  it("allows a finalised document", () => {
    expect(generatedBlockedReason("FINALIZED")).toBeNull();
  });
  it("blocks a draft with the reason in plain words", () => {
    expect(generatedBlockedReason("DRAFT")).toBe("Finalise this document before sending it for signing.");
  });
});
