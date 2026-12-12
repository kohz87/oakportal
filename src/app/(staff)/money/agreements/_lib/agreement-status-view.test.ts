import { describe, expect, it } from "vitest";
import { agreementStatusView } from "./agreement-status-view";

describe("agreementStatusView", () => {
  it("labels each status", () => {
    expect(agreementStatusView("DRAFT", null)).toEqual({ label: "Draft", tone: "amber" });
    expect(agreementStatusView("EFFECTIVE", null)).toEqual({ label: "Effective", tone: "green" });
    expect(agreementStatusView("CANCELLED", null)).toEqual({ label: "Cancelled draft", tone: "grey" });
    expect(agreementStatusView("CANCELLED", "2026-11-18T02:00:00.000Z")).toEqual({ label: "Terminated", tone: "grey" });
  });
});
