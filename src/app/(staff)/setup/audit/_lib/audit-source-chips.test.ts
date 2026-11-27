import { describe, expect, it } from "vitest";
import { activeSourceChip } from "./audit-source-chips";

describe("activeSourceChip", () => {
  it("picks All with no channel or area", () => {
    expect(activeSourceChip({ channel: "", resource: "" })).toBe("all");
  });
  it("picks a channel chip and an area chip", () => {
    expect(activeSourceChip({ channel: "MCP", resource: "" })).toBe("mcp");
    expect(activeSourceChip({ channel: "", resource: "esigning" })).toBe("esigning");
    expect(activeSourceChip({ channel: "PORTAL", resource: "" })).toBe("manual");
  });
  it("picks none for a combination the chips do not offer", () => {
    expect(activeSourceChip({ channel: "SYSTEM", resource: "" })).toBeNull();
  });
});
