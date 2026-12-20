import { describe, expect, it } from "vitest";
import { readFieldTooltip } from "./read-field-tooltip";

const ON = { tooltipEnabled: true };

describe("readFieldTooltip", () => {
  it("is off by default (no validation at all)", () => {
    expect(readFieldTooltip({ helpText: "Help", validation: null })).toBeNull();
    expect(readFieldTooltip({ helpText: "Help", validation: {} })).toBeNull();
  });

  it("is off when the stored flag is the string \"true\"", () => {
    expect(readFieldTooltip({ helpText: "Help", validation: { tooltipEnabled: "true" } })).toBeNull();
  });

  it("is off when enabled but the help text is blank or missing", () => {
    expect(readFieldTooltip({ helpText: null, validation: ON })).toBeNull();
    expect(readFieldTooltip({ helpText: "  ", validation: ON })).toBeNull();
  });

  it("shows on hover by default when enabled", () => {
    expect(readFieldTooltip({ helpText: "Help", validation: ON })).toEqual({
      content: { kind: "text", text: "Help" },
      mode: "hover",
      tint: "grey",
    });
  });

  it("shows on click for the inline mode", () => {
    expect(readFieldTooltip({ helpText: "Help", validation: { ...ON, tooltipMode: "inline" } })?.mode).toBe("click");
  });

  it("falls back to hover for an unknown mode", () => {
    expect(readFieldTooltip({ helpText: "Help", validation: { ...ON, tooltipMode: "sideways" } })?.mode).toBe("hover");
  });

  it("maps the background colour to a token tint", () => {
    expect(readFieldTooltip({ helpText: "Help", validation: { ...ON, tooltipInfoBackgroundColor: "#e0f2fe" } })?.tint).toBe("blue");
    expect(readFieldTooltip({ helpText: "Help", validation: { ...ON, tooltipInfoBackgroundColor: "#fee2e2" } })?.tint).toBe("red");
  });

  it("treats malformed validation as no tooltip", () => {
    expect(readFieldTooltip({ helpText: "Help", validation: [] })).toBeNull();
    expect(readFieldTooltip({ helpText: "Help", validation: "x" })).toBeNull();
  });
});
