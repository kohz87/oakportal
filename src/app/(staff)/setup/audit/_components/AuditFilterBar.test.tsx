import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { auditChannelLabel } from "@/lib/labels/audit-channel-label";
import { readAuditSearch } from "../_lib/read-audit-search";
import { AuditFilterBar } from "./AuditFilterBar";

// The More menu opens by itself in static markup, so its contents are rendered.
vi.mock("@/components/ui", async (orig) => {
  const { createElement } = await import("react");
  return {
    ...(await orig<typeof import("@/components/ui")>()),
    MoreMenu: ({ children }: { children: (close: () => void) => ReactNode }) => createElement("div", null, children(() => {})),
  };
});

describe("AuditFilterBar", () => {
  const filter = readAuditSearch({});
  const render = (total: number) =>
    renderToStaticMarkup(<AuditFilterBar filter={filter} exportHref="/setup/audit/export" total={total} exportLimit={5000} />);

  it("says the CSV export holds only the newest rows when the log is longer than the limit", () => {
    const html = render(5848);
    const note = "The CSV export holds the newest 5,000 of 5,848";
    expect(html).toContain(note);
    expect(html.indexOf(note)).toBeGreaterThan(html.indexOf("Export CSV"));
  });

  it("says nothing about the limit when the whole log fits", () => {
    expect(render(5000)).not.toContain("CSV export holds");
  });

  it("names each channel in the list, after All channels", () => {
    const html = render(10);
    expect(html).toContain("All channels");
    for (const channel of ["PORTAL", "CLIENT_LINK", "MCP", "SCORE", "SYSTEM"]) {
      const option = new RegExp('<option value="' + channel + '"[^>]*>' + auditChannelLabel(channel).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
      expect(html).toMatch(option);
    }
  });
});
