import { describe, expect, it, vi } from "vitest";
import { findElement } from "../../../../../tests/helpers/find-element";

vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({}) }));
vi.mock("@/server/coa/list-accounts", () => ({ listAccounts: async () => [] }));
vi.mock("@/server/coa/list-company-options", () => ({ listCompanyOptions: async () => [] }));
vi.mock("@/server/coa/list-mappings", () => ({ MAPPINGS_LIST_LIMIT: 5000, listMappings: async () => ({ mappings: Array.from({ length: 120 }, (_, n) => ({ id: "m" + n, companyId: "c1" })), cut: false }) }));
vi.mock("../../_shared/load-company-names", () => ({ loadCompanyNames: async () => new Map() }));
vi.mock("./_components/AccountTree", () => ({ AccountTree: () => null }));
vi.mock("./_components/AddAccountButton", () => ({ AddAccountButton: () => null }));
vi.mock("./_components/MappingsPanel", () => ({ MappingsPanel: () => null }));
import Page from "./page";
import { MappingsPanel } from "./_components/MappingsPanel";

describe("Chart of accounts page, mappings", () => {
  it("passes the page, the sort and the cut flag to the mappings panel", async () => {
    const node = await Page({ searchParams: Promise.resolve({ mappings: "1", page: "2", sort: "company", dir: "desc" }) });
    const panel = findElement<{ page: number; sort: { key: string; dir: string } | undefined; cut: boolean; mappings: unknown[] }>(node, MappingsPanel)!;
    expect(panel.props.page).toBe(2);
    expect(panel.props.sort).toEqual({ key: "company", dir: "desc" });
    expect(panel.props.cut).toBe(false);
    expect(panel.props.mappings).toHaveLength(120);
  });
});
