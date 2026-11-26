import { describe, expect, it } from "vitest";
import { agreementStatusView } from "./agreement-status-view";

describe("agreementStatusView", () => {
  it("labels each status", () => {
    expect(agreementStatusView("DRAFT")).toEqual({ label: "Draft", tone: "amber" });
    expect(agreementStatusView("EFFECTIVE")).toEqual({ label: "Effective", tone: "green" });
    expect(agreementStatusView("CANCELLED")).toEqual({ label: "Cancelled", tone: "grey" });
  });
});
