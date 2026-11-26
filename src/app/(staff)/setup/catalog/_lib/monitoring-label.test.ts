import { describe, expect, it } from "vitest";
import { monitoringLabel } from "./monitoring-label";

describe("monitoringLabel", () => {
  it("labels each profile", () => {
    expect(monitoringLabel("CORPORATE_TAX")).toBe("Corporate tax");
    expect(monitoringLabel("NOMINEE_DIRECTOR")).toBe("Nominee director");
  });
});
