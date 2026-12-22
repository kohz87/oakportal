import { describe, expect, it } from "vitest";
import { masterPayload } from "./master-payload";
import { missingMasterValues } from "./missing-master-values";

describe("masterPayload", () => {
  it("sends an unanswered question blank, so it is counted as missing, and leaves out what is not asked", () => {
    const sent = masterPayload(["custom.agreed", "custom.venue"], { "custom.venue": "ZZ Hall", "custom.off": "ZZ" });
    expect(sent).toEqual({ "custom.agreed": "", "custom.venue": "ZZ Hall" });
    expect(missingMasterValues(["custom.agreed", "custom.venue"], sent)).toEqual(["custom.agreed"]);
  });
});
