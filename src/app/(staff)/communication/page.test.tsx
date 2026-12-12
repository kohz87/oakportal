import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import Page from "./page";

const state = vi.hoisted(() => ({ canUpdate: false }));
const logButton = vi.hoisted(() => vi.fn((p: { size?: string }) => (p ? null : null)));

vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({}) }));
vi.mock("@/lib/permissions/has-permission", () => ({
  hasPermission: async (_ctx: unknown, resource: string, action: string) =>
    resource === "connectors" ? action === "read" || (action === "update" && state.canUpdate) : false,
}));
vi.mock("@/lib/workspace/load-user-names", () => ({ loadUserNames: async () => new Map() }));
vi.mock("@/server/communication/list-communications", () => ({ listCommunications: async () => [] }));
vi.mock("@/server/mailbox-sync/read-mailbox-status", () => ({ readMailboxStatus: async () => ({ configured: false }) }));
vi.mock("../_shared/load-company-choices", () => ({ loadCompanyChoices: async () => null }));
vi.mock("../_shared/load-company-names", () => ({ loadCompanyNames: async () => new Map() }));
vi.mock("./_lib/load-logged-communications", () => ({
  loadLoggedCommunications: async () => ({ rows: [], canEdit: false, canRemove: false }),
}));
vi.mock("./_lib/mailbox-status-text", () => ({ mailboxStatusText: () => null }));
vi.mock("./_components/CommunicationFilters", () => ({ CommunicationFilters: () => null }));
vi.mock("./_components/LogCommunicationButton", () => ({ LogCommunicationButton: (p: { size?: string }) => logButton(p) }));
vi.mock("./_components/LoggedCommunicationTable", () => ({ LoggedCommunicationTable: () => null }));
vi.mock("./_components/SyncMailboxButton", () => ({ SyncMailboxButton: () => null }));
vi.mock("@/components/ui", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/components/ui")>()),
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
});
