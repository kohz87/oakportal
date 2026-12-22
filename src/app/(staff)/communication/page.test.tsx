import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { Pager, type PagerProps } from "@/components/ui/Pager";
import Page from "./page";

const state = vi.hoisted(() => ({ canUpdate: false, emails: 0, calls: 0, asked: [] as { which: string; view: { page: number; size: number; sort?: unknown } }[] }));
const logButton = vi.hoisted(() => vi.fn((p: { size?: string }) => (p ? null : null)));

vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({}) }));
vi.mock("@/lib/permissions/has-permission", () => ({
  hasPermission: async (_ctx: unknown, resource: string, action: string) =>
    resource === "connectors" ? action === "read" || (action === "update" && state.canUpdate) : false,
}));
vi.mock("./_lib/load-matched-emails", () => ({
  loadMatchedEmails: async (_ctx: unknown, _scope: unknown, view: { page: number; size: number }) => {
    state.asked.push({ which: "emails", view });
    return { rows: [], total: state.emails, page: Math.min(view.page, Math.max(1, Math.ceil(state.emails / 50))) };
  },
}));
vi.mock("@/server/mailbox-sync/read-mailbox-status", () => ({ readMailboxStatus: async () => ({ configured: false }) }));
vi.mock("../_shared/load-company-choices", () => ({ loadCompanyChoices: async () => null }));
vi.mock("./_lib/load-logged-communications", () => ({
  loadLoggedCommunications: async (_ctx: unknown, _scope: unknown, view: { page: number; size: number }) => {
    state.asked.push({ which: "calls", view });
    return { rows: [], canEdit: false, canRemove: false, total: state.calls, page: Math.min(view.page, Math.max(1, Math.ceil(state.calls / 50))) };
  },
}));
vi.mock("./_lib/mailbox-status-text", () => ({ mailboxStatusText: () => null }));
vi.mock("./_components/CommunicationFilters", () => ({ CommunicationFilters: () => null }));
vi.mock("./_components/LogCommunicationButton", () => ({ LogCommunicationButton: (p: { size?: string }) => logButton(p) }));
vi.mock("./_components/LoggedCommunicationTable", () => ({ LoggedCommunicationTable: () => null }));
vi.mock("./_components/SyncMailboxButton", () => ({ SyncMailboxButton: () => null }));
const scrolls = vi.hoisted(() => [] as (boolean | undefined)[]);
vi.mock("@/components/ui", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/components/ui")>()),
  Pager: (p: PagerProps) => {
    scrolls.push(p.scroll);
    return <Pager {...p} />;
  },
  DataTable: (p: { emptyHint?: ReactNode; emptyAction?: ReactNode }) => <div>{p.emptyHint}{p.emptyAction}</div>,
}));

describe("communication page setup link", () => {
  it("points a person who can only read connectors to an administrator", async () => {
    state.canUpdate = false;
    const html = renderToStaticMarkup(await Page({ searchParams: Promise.resolve({}) }));
    expect(html).toContain("until an administrator sets up");
    expect(html).not.toContain("/setup/connectors");
    expect(html).not.toContain("Open connectors");
  });

  it("links to connector setup for a person who can update connectors", async () => {
    state.canUpdate = true;
    const html = renderToStaticMarkup(await Page({ searchParams: Promise.resolve({}) }));
    expect(html).toContain("Open connectors");
    expect(html).toContain('href="/setup/connectors"');
  });

  it("shows Log a call or note at the normal size beside Sync now", async () => {
    logButton.mockClear();
    renderToStaticMarkup(await Page({ searchParams: Promise.resolve({}) }));
    expect(logButton.mock.calls[0][0].size).toBe("md");
  });

  it("pages the emails and the calls on their own, and each pager keeps the other's page and the sort", async () => {
    state.emails = 120;
    state.calls = 120;
    state.asked.length = 0;
    const html = renderToStaticMarkup(await Page({ searchParams: Promise.resolve({ emailPage: "2", logPage: "3", sort: "when", dir: "desc" }) }));
    expect(state.asked).toEqual(expect.arrayContaining([
      { which: "emails", view: { page: 2, size: 50, sort: { key: "when", dir: "desc" } } },
      { which: "calls", view: { page: 3, size: 50, sort: { key: "when", dir: "desc" } } },
    ]));
    expect(html).toContain("51-100 of 120 emails");
    expect(html).toContain("101-120 of 120 entries");
    // Regression: Next on the calls table jumped back to the top of the page.
    expect(scrolls.slice(-2)).toEqual([false, false]);
    // The emails pager keeps the calls on page 3; the calls pager keeps the emails on page 2.
    expect(html).toContain("sort=when&amp;dir=desc&amp;logPage=3&amp;emailPage=3");
    expect(html).toContain("sort=when&amp;dir=desc&amp;emailPage=2");
    state.emails = 0;
    state.calls = 0;
  });
});
