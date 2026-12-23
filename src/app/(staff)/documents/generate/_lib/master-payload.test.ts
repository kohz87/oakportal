import { describe, expect, it } from "vitest";
import { masterPayload } from "./master-payload";

describe("masterPayload", () => {
  it("sends an unanswered question blank and leaves out what is not asked", () => {
    const sent = masterPayload(["custom.agreed", "custom.venue"], { "custom.venue": "ZZ Hall", "custom.off": "ZZ" });
    expect(sent).toEqual({ "custom.agreed": "", "custom.venue": "ZZ Hall" });
  });
});
