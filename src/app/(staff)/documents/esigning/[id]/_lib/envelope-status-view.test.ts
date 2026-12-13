import { describe, expect, it } from "vitest";
import { envelopeStatusView } from "./envelope-status-view";

describe("envelopeStatusView", () => {
  it("shows a sent or in-progress envelope as In progress in amber", () => {
    expect(envelopeStatusView("SENT")).toEqual({ label: "In progress", tone: "amber" });
    expect(envelopeStatusView("IN_PROGRESS")).toEqual({ label: "In progress", tone: "amber" });
  });

  it("keeps the shared wording for the other statuses", () => {
    expect(envelopeStatusView("COMPLETED").label).toBe("Completed");
    expect(envelopeStatusView("VOIDED").label).toBe("Voided");
  });
});
