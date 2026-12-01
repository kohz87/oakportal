import { describe, expect, it } from "vitest";
import { fyeClearReasonForProposal } from "./fye-clear-reason-for-proposal";

describe("fyeClearReasonForProposal", () => {
  it("names the proposal", () => {
    expect(fyeClearReasonForProposal("BizFile update")).toBe("Cleared by an accepted change: BizFile update");
  });
  it("has no trailing colon when there is no title", () => {
    expect(fyeClearReasonForProposal(null)).toBe("Cleared by an accepted change");
    expect(fyeClearReasonForProposal("   ")).toBe("Cleared by an accepted change");
  });
  it("stays within 200 characters for a long title", () => {
    expect(fyeClearReasonForProposal("x".repeat(500)).length).toBe(200);
  });
});
