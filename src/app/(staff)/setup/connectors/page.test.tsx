import { describe, expect, it, vi } from "vitest";
import { Pager } from "@/components/ui";
import { findElement } from "../../../../../tests/helpers/find-element";

const mocks = vi.hoisted(() => ({ usage: vi.fn<(...args: unknown[]) => Promise<unknown[]>>(async () => []) }));
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({ workspaceId: "w1" }) }));
vi.mock("@/server/auth/microsoft/sign-in-redirect-uri", () => ({ signInRedirectUri: () => "" }));
vi.mock("@/server/home/load-system-notices", () => ({ loadSystemNotices: async () => [] }));
vi.mock("@/server/connectors/list-connectors", () => ({ listConnectors: async () => [] }));
vi.mock("@/server/connectors/count-connector-usage", () => ({ countConnectorUsage: async () => 120 }));
vi.mock("@/server/connectors/list-connector-usage", () => ({ listConnectorUsage: mocks.usage }));
vi.mock("../../_shared/SystemNoticeStrip", () => ({ SystemNoticeStrip: () => null }));
vi.mock("./_components/ConnectorDrawer", () => ({ ConnectorDrawer: () => null }));
vi.mock("./_components/ConnectorGroups", () => ({ ConnectorGroups: () => null }));
vi.mock("./_components/ConnectorUsageCard", () => ({ ConnectorUsageCard: () => null }));
import Page from "./page";

describe("Connectors page, usage log", () => {
  it("reads the page asked for and counts the whole log for the pager", async () => {
    const node = await Page({ searchParams: Promise.resolve({ tab: "usage", page: "2" }) });
    expect(mocks.usage).toHaveBeenCalledWith(expect.anything(), { page: 2, limit: 50 });
    const pager = findElement<{ page: number; total: number; baseHref: string }>(node, Pager)!;
    expect(pager.props.page).toBe(2);
    expect(pager.props.total).toBe(120);
    expect(pager.props.baseHref).toBe("/setup/connectors?tab=usage");
  });
});
