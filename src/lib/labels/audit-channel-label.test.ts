import { describe, expect, it } from "vitest";
import { auditChannelLabel } from "./audit-channel-label";

describe("auditChannelLabel", () => {
  it("names the known channels", () => {
    expect(auditChannelLabel("CLIENT_LINK")).toBe("Client link");
    expect(auditChannelLabel("MCP")).toBe("Agent (MCP)");
  });
  it("reads one way on every page: Manual for the portal, the area for E-signing and Forms", () => {
    expect(auditChannelLabel("PORTAL")).toBe("Manual");
    expect(auditChannelLabel("PORTAL", "ESIGNING_ENVELOPE")).toBe("E-signing");
    expect(auditChannelLabel("PORTAL", "forms")).toBe("Forms");
  });
  it("shows an unknown channel as it came", () => {
    expect(auditChannelLabel("FUTURE_CHANNEL")).toBe("FUTURE_CHANNEL");
  });
});
