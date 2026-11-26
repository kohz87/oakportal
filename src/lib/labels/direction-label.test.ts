import { describe, expect, it } from "vitest";
import { directionLabel } from "./direction-label";

describe("directionLabel", () => {
  it("labels inbound and outbound", () => {
    expect(directionLabel("INBOUND")).toBe("Inbound");
    expect(directionLabel("OUTBOUND")).toBe("Outbound");
  });
  it("returns unknown keys unchanged", () => {
    expect(directionLabel("SIDEWAYS")).toBe("SIDEWAYS");
  });
});
