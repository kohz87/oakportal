import { describe, expect, it } from "vitest";
import { auditChannelLabel } from "./audit-channel-label";

describe("auditChannelLabel", () => {
  it("names the known channels", () => {
    expect(auditChannelLabel("CLIENT_LINK")).toBe("Client link");
    expect(auditChannelLabel("MCP")).toBe("Agent (MCP)");
  });
  it("shows an unknown channel as it came", () => {
    expect(auditChannelLabel("FUTURE_CHANNEL")).toBe("FUTURE_CHANNEL");
  });
});
