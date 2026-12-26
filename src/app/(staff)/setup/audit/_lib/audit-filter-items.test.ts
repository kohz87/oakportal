import { describe, expect, it } from "vitest";
import { auditFilterSchema } from "@/server/audit-log/schemas";
import { formatDate } from "@/lib/time/format";
import { singaporeDayStart } from "@/server/audit-log/singapore-day-start";
import { auditFilterItems } from "./audit-filter-items";

describe("auditFilterItems", () => {
  it("shows no chips when no filter is set", () => {
    expect(auditFilterItems(auditFilterSchema.parse({}))).toEqual([]);
  });

  it("gives one chip per active filter, in order, with plain labels", () => {
    const filter = auditFilterSchema.parse({
      actor: "Mei Ling",
      resource: "esigning",
      action: "SIGN_IN_FAILED",
      channel: "MCP",
      from: "2026-12-01",
      to: "2026-12-11",
      page: 3,
    });
    const items = auditFilterItems(filter);
    expect(items.map((item) => item.key)).toEqual(["actor", "resource", "action", "channel", "from", "to"]);
    expect(items.map((item) => item.label)).toEqual([
      "Person: Mei Ling",
      "Area: E-signing",
      "Action: Sign in failed",
      "Channel: Agent (MCP)",
      "From: " + formatDate(singaporeDayStart("2026-12-01")),
      "To: " + formatDate(singaporeDayStart("2026-12-11")),
    ]);
  });

  it("words a shown signing link as shown, not copied", () => {
    const items = auditFilterItems(auditFilterSchema.parse({ action: "ESIGNING_LINK_COPIED" }));
    expect(items.map((item) => item.label)).toEqual(["Action: Signing link shown to staff"]);
  });

  it("names the area and the actions of sections by the word people read", () => {
    const items = auditFilterItems(auditFilterSchema.parse({ resource: "partials", action: "PARTIAL_CREATED" }));
    expect(items.map((item) => item.label)).toEqual(["Area: Sections", "Action: Section created"]);
  });

  it("drops only its own filter and the page from a chip's link", () => {
    const filter = auditFilterSchema.parse({
      actor: "Mei Ling",
      resource: "esigning",
      action: "SIGN_IN_FAILED",
      channel: "MCP",
      from: "2026-12-01",
      to: "2026-12-11",
      page: 3,
    });
    const from = auditFilterItems(filter).find((item) => item.key === "from");
    expect(from?.href).not.toContain("from=");
    expect(from?.href).not.toContain("page=");
    expect(from?.href).toContain("to=2026-12-11");
    expect(from?.href).toContain("channel=MCP");
  });
});
