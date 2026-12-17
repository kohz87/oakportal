import { describe, expect, it } from "vitest";
import { masterPayload } from "./master-payload";
import { missingMasterValues } from "./missing-master-values";

describe("masterPayload", () => {
  it("sends No for an unticked box, so it is not counted as missing", () => {
    const sent = masterPayload(["custom.agreed", "custom.venue"], {}, [{ key: "custom.agreed", type: "boolean" }, { key: "custom.venue", type: "text" }]);
    expect(sent).toEqual({ "custom.agreed": "no", "custom.venue": "" });
    expect(missingMasterValues(["custom.agreed", "custom.venue"], sent)).toEqual(["custom.venue"]);
  });
});
