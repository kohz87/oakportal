import { describe, expect, it } from "vitest";
import { intakeKindLabel } from "./intake-kind-label";
import { intakeKindOf } from "./intake-kind";
import { parseIntakeKindParam } from "./parse-intake-kind-param";

describe("intakeKindOf", () => {
  it("uses the sourceKind when the proposal has one", () => {
    expect(intakeKindOf({ sourceKind: "BIZFILE", source: "AGENT" })).toBe("BIZFILE");
  });

  it("treats legacy agent and Score proposals without a sourceKind as Agent items", () => {
    expect(intakeKindOf({ sourceKind: null, source: "AGENT" })).toBe("AGENT");
    expect(intakeKindOf({ sourceKind: null, source: "SCORE" })).toBe("AGENT");
  });

  it("falls back to the source for other legacy rows", () => {
    expect(intakeKindOf({ sourceKind: null, source: "FORM" })).toBe("FORM");
    expect(intakeKindOf({ sourceKind: null, source: "EMAIL" })).toBe("EMAIL");
  });
});

describe("parseIntakeKindParam", () => {
  it("accepts a known source and treats anything else as All", () => {
    expect(parseIntakeKindParam("FORM")).toBe("FORM");
    expect(parseIntakeKindParam("form")).toBeNull();
    expect(parseIntakeKindParam(undefined)).toBeNull();
  });
});

describe("intakeKindLabel", () => {
  it("names the agent source the way the inbox shows it", () => {
    expect(intakeKindLabel("AGENT")).toBe("Agent via MCP");
  });
});
