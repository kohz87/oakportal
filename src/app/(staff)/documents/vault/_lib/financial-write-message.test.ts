import { describe, expect, it } from "vitest";
import { financialWriteMessage } from "./financial-write-message";

describe("financialWriteMessage", () => {
  it("says the done text when the change was made and 'Sent for approval' for a proposal", () => {
    expect(financialWriteMessage({ kind: "done", value: {} }, "Saved.")).toEqual({ ok: true, message: "Saved." });
    expect(financialWriteMessage({ kind: "proposed", proposalId: "p1" }, "Saved.")).toEqual({ ok: true, message: "Sent for approval." });
  });
});
