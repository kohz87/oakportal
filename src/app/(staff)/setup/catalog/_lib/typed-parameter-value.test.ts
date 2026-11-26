import { describe, expect, it } from "vitest";
import { typedParameterValue } from "./typed-parameter-value";

describe("typedParameterValue", () => {
  it("reads integers and decimals as numbers", () => {
    expect(typedParameterValue("INTEGER", "12")).toBe(12);
    expect(typedParameterValue("INTEGER", "-3")).toBe(-3);
    expect(typedParameterValue("DECIMAL", "1.5")).toBe(1.5);
  });
  it("keeps values that do not parse as text", () => {
    expect(typedParameterValue("INTEGER", "1.5")).toBe("1.5");
    expect(typedParameterValue("DECIMAL", "abc")).toBe("abc");
  });
  it("reads booleans", () => {
    expect(typedParameterValue("BOOLEAN", "true")).toBe(true);
    expect(typedParameterValue("BOOLEAN", "false")).toBe(false);
    expect(typedParameterValue("BOOLEAN", "yes")).toBe("yes");
  });
  it("leaves dates, strings and enums as text", () => {
    expect(typedParameterValue("DATE", "2026-12-31")).toBe("2026-12-31");
    expect(typedParameterValue("ENUM", "AGM")).toBe("AGM");
  });
});
