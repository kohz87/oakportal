import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { auditChannelLabel } from "@/lib/labels/audit-channel-label";
import { AuditThrough } from "./AuditThrough";

describe("AuditThrough", () => {
  it("names an agent entry Agent (MCP), from the same label as the audit log, in a violet pill", () => {
    const html = renderToStaticMarkup(<AuditThrough channel="MCP" />);
    expect(html).toContain(auditChannelLabel("MCP"));
    expect(html).toContain("Agent (MCP)");
    expect(html).not.toContain("via MCP");
    expect(html).toContain("t-violet");
  });

  it("names a portal entry by the part of the portal it came from, or Manual", () => {
    expect(renderToStaticMarkup(<AuditThrough channel="PORTAL" kind="sign" />)).toBe("E-signing");
    expect(renderToStaticMarkup(<AuditThrough channel="PORTAL" kind="docs" />)).toBe("Documents");
    expect(renderToStaticMarkup(<AuditThrough channel="PORTAL" />)).toBe("Manual");
  });

  it("keeps the client link wording for a client-link entry", () => {
    expect(renderToStaticMarkup(<AuditThrough channel="CLIENT_LINK" />)).toBe("Client link");
  });
});
