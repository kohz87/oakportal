import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { countFailedSignIns } from "@/server/audit-log/count-failed-sign-ins";
import { listAuditLog } from "@/server/audit-log/list-audit-log";
import Page from "./page";

vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: vi.fn(async () => ({})) }));
vi.mock("@/server/audit-log/list-audit-log", () => ({
  listAuditLog: vi.fn(async () => ({ rows: [], total: 0, page: 1, pageSize: 50, pageCount: 1 })),
}));
vi.mock("@/server/audit-log/count-audit-stats", () => ({ countAuditStats: vi.fn(async () => ({ total: 4, mcp: 2, clientLink: 1 })) }));
vi.mock("@/server/audit-log/count-failed-sign-ins", () => ({ countFailedSignIns: vi.fn(async () => 3) }));
vi.mock("@/server/audit-log/export-audit-log", () => ({ AUDIT_EXPORT_LIMIT: 5000 }));
vi.mock("./_lib/load-audit-detail", () => ({ loadAuditDetail: vi.fn(async () => null) }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  usePathname: () => "/setup/audit",
  useSearchParams: () => new URLSearchParams(),
}));

async function render(params: Record<string, string>): Promise<string> {
  return renderToStaticMarkup(await Page({ searchParams: Promise.resolve(params) }));
}

beforeEach(() => {
  // Wednesday 11 Dec 2026, 10:00 in Singapore: the month starts on 1 Dec.
  vi.useFakeTimers({ now: new Date("2026-12-11T10:00:00+08:00") });
});

afterEach(() => {
  vi.useRealTimers();
});

describe("audit page", () => {
  it("links each KPI tile from a clean filter, and shows the active filters", async () => {
    const html = await render({ actor: "Mei", page: "3" });
    expect(html).toContain('href="/setup/audit?from=2026-12-01"');
    expect(html).toContain('href="/setup/audit?channel=MCP&amp;from=2026-12-01"');
    expect(html).toContain('href="/setup/audit?channel=CLIENT_LINK&amp;from=2026-12-01"');
    expect(html).toContain('href="/setup/audit?action=SIGN_IN_FAILED&amp;from=2026-12-11&amp;to=2026-12-11"');
    expect(html).toContain("Filtered by");
    expect(html).toContain("Person: Mei");
    expect(html).toContain("Today, Singapore time");
  });

  it("counts failed logins from the start of today in Singapore, not the last 24 hours", async () => {
    // 00:30 in Singapore is still the day before in UTC.
    vi.setSystemTime(new Date("2026-12-11T00:30:00+08:00"));
    const html = await render({});
    expect(countFailedSignIns).toHaveBeenLastCalledWith(expect.anything(), new Date("2026-12-11T00:00:00+08:00"));
    expect(html).toContain('href="/setup/audit?action=SIGN_IN_FAILED&amp;from=2026-12-11&amp;to=2026-12-11"');
  });

  it("names the active filters when a search matches no entries", async () => {
    const html = await render({ actor: "Mei", page: "3" });
    expect(html).toContain("No audit entries match Person: Mei");
  });

  it("says no entries exist yet, with no filter on", async () => {
    const html = await render({});
    expect(html).toContain("No audit entries yet");
    expect(html).not.toContain("Filtered by");
    expect(html).not.toContain("match these filters");
  });

  it("shows the last page for a page past the end", async () => {
    vi.mocked(listAuditLog)
      .mockResolvedValueOnce({ rows: [], total: 120, page: 9, pageSize: 50, pageCount: 3 })
      .mockResolvedValueOnce({ rows: [], total: 120, page: 3, pageSize: 50, pageCount: 3 });
    const html = await render({ actor: "Mei", page: "9" });
    expect(listAuditLog).toHaveBeenLastCalledWith(expect.anything(), expect.objectContaining({ actor: "Mei", page: 3 }));
    expect(html).toContain("101-120 of 120 entries · page 3 of 3");
    expect(html).not.toContain("past the last entry");
  });

  it("offers a jump to a page, and every page link keeps the filters", async () => {
    vi.mocked(listAuditLog).mockResolvedValueOnce({ rows: [], total: 120, page: 2, pageSize: 50, pageCount: 3 });
    const html = await render({ actor: "Mei", page: "2" });
    expect(html).toContain("Go to page");
    expect(html).toContain("51-100 of 120 entries");
    expect(html).toContain('href="/setup/audit?actor=Mei&amp;page=3"');
  });

  it("still says how many entries there are when they fit on one page", async () => {
    vi.mocked(listAuditLog).mockResolvedValueOnce({ rows: [], total: 12, page: 1, pageSize: 50, pageCount: 1 });
    const html = await render({});
    expect(html).toContain("12 entries");
    expect(html).not.toContain("Go to page");
  });

  it("leaves the CSV limit note to the Export menu, even past the limit", async () => {
    vi.mocked(listAuditLog).mockResolvedValueOnce({ rows: [], total: 5848, page: 1, pageSize: 50, pageCount: 117 });
    const html = await render({});
    expect(html).not.toContain("CSV export holds");
  });
});
