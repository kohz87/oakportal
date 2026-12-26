import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { AuditTable } from "./AuditTable";

vi.mock("../../_components/TableTools", () => ({ TableTools: () => null }));

describe("AuditTable", () => {
  const row = { id: "a1", time: "12 Dec 2026, 00:17", action: "COMPANY_UPDATED", tone: "grey", summary: "Updated", actor: "Agent", source: "Agent (MCP)", viaMcp: true, href: "/setup/audit?entry=a1" };

  it("names an agent entry's source in its pill, as the drawer does", () => {
    const html = renderToStaticMarkup(
      <AuditTable rows={[row] as never} toolbarLeft={null} sort={{ baseHref: "/setup/audit", presorted: true }} empty={{ title: "None", hint: "" } as never} emptyHref="/setup/audit" />,
    );
    expect(html).toContain("Agent (MCP)");
    expect(html).not.toContain("via MCP");
  });

  it("has no older word for a section in the hover text of an action", () => {
    const html = renderToStaticMarkup(
      <AuditTable rows={[{ ...row, action: "PARTIAL_CREATED" }] as never} toolbarLeft={null} sort={{ baseHref: "/setup/audit", presorted: true }} empty={{ title: "None", hint: "" } as never} emptyHref="/setup/audit" />,
    );
    expect(html).toContain('title="SECTION_CREATED"');
  });
});
