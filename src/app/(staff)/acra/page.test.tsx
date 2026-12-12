import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Page from "./page";

const state = vi.hoisted(() => ({ hasData: false, found: [] as unknown[] }));

vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({}) }));
vi.mock("@/server/acra/get-acra-sync-state", () => ({ getAcraSyncState: async () => null }));
vi.mock("@/server/acra/search-acra-entities", () => ({ ACRA_SEARCH_LIMIT: 50, searchAcraEntities: async () => state.found }));
vi.mock("@/server/acra/find-client-company-ids", () => ({ findClientCompanyIds: async () => new Map() }));
vi.mock("@/server/acra/has-acra-data", () => ({ hasAcraData: async () => state.hasData }));
vi.mock("./_components/AcraTable", () => ({
  AcraTable: (p: { emptyText: string; emptyHint?: string; rows: unknown[] }) => <div>{p.emptyText}|{p.emptyHint ?? ""}|rows:{p.rows.length}</div>,
}));
vi.mock("./_components/AcraProspectDialog", () => ({ AcraProspectDialog: () => null }));

async function render(params: Record<string, string>) {
  return renderToStaticMarkup(await Page({ searchParams: Promise.resolve(params) }));
}

beforeEach(() => {
  state.hasData = false;
  state.found = [];
});

describe("ACRA records page", () => {
  it("says Oakportal holds no ACRA data yet, with or without a search", async () => {
    const searches: Record<string, string>[] = [{}, { q: "zz" }];
    for (const params of searches) {
      const html = await render(params);
      expect(html).toContain("No ACRA data in Oakportal yet; sync comes after launch");
      expect(html).not.toContain("No ACRA entities match");
      expect(html).not.toContain("once it is set up");
      expect(html).not.toContain("Try part of the name");
    }
  });

  it("says no entities match once data is held and a search finds nothing", async () => {
    state.hasData = true;
    const html = await render({ q: "zz" });
    expect(html).toContain("No ACRA entities match");
    expect(html).toContain("Try part of the name");
    expect(html).not.toContain("No ACRA data");
  });

  it("describes the data as used to verify company records", async () => {
    const html = await render({});
    expect(html).toContain("used to verify company records");
    expect(html).not.toContain("name check");
  });

  it("marks Sync now as coming after launch, not as needing a connector", async () => {
    const html = await render({});
    expect(html).toContain("Sync now");
    expect(html).toContain("Comes after launch");
    expect(html).not.toContain("Needs the");
  });

  const entities = (count: number) =>
    Array.from({ length: count }, (_, i) => ({ uen: `T00${String(i).padStart(5, "0")}Z`, entityName: `Made up ${i}`, entityType: "LOCAL COMPANY", entityStatus: "Live", registrationIncorporateDate: null, primarySsicCode: null, primarySsicDescription: null }));

  it("shows 50 rows and says so when a 51st match exists", async () => {
    state.found = entities(51);
    const html = await render({});
    expect(html).toContain("rows:50");
    expect(html).toContain("Showing the first 50 by name. Search by name or UEN to find others.");
  });

  it("shows no note when exactly 50 match", async () => {
    state.found = entities(50);
    const html = await render({});
    expect(html).toContain("rows:50");
    expect(html).not.toContain("Showing the first");
  });
});
