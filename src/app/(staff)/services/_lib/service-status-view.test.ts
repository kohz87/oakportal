import { describe, expect, it } from "vitest";
import { applicabilityView } from "./applicability-view";
import { cadenceLabel } from "./cadence-label";
import { serviceStatusView } from "./service-status";

describe("service status view", () => {
  it("labels each service status", () => {
    expect(serviceStatusView("ACTIVE")).toEqual({ label: "Active", tone: "green" });
    expect(serviceStatusView("ENDED").tone).toBe("grey");
  });

  it("labels rule applicability and cadence", () => {
    expect(applicabilityView("MISSING_INPUT")).toEqual({ label: "Missing input", tone: "amber" });
    expect(cadenceLabel("SEMI_ANNUALLY")).toBe("Half-yearly");
    expect(cadenceLabel("UNKNOWN")).toBe("UNKNOWN");
  });
});
