import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Page from "./page";

const state = vi.hoisted(() => ({ hasData: false, found: [] as unknown[], canUpdate: true, sync: null as unknown }));

vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({}) }));
vi.mock("@/server/acra/get-acra-sync-state", () => ({ getAcraSyncState: async () => state.sync }));
vi.mock("@/server/acra/search-acra-entities", () => ({ ACRA_SEARCH_LIMIT: 50, searchAcraEntities: async () => state.found }));
vi.mock("@/lib/permissions/has-permission", () => ({ hasPermission: async (_ctx: unknown, _r: string, action: string) => action === "update" && state.canUpdate }));
vi.mock("./_components/AcceptSmallerRegisterButton", () => ({ AcceptSmallerRegisterButton: (p: { refusal: string }) => <button data-refusal={p.refusal}>Accept the smaller register</button> }));
vi.mock("./_components/SyncNowButton", () => ({ SyncNowButton: (p: { running: boolean }) => <button>Sync now button running:{String(p.running)}</button> }));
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
  state.canUpdate = true;
  state.sync = null;
});

describe("ACRA records page", () => {
  it("says Oakportal holds no ACRA data yet, with or without a search", async () => {
    const searches: Record<string, string>[] = [{}, { q: "zz" }];
    for (const params of searches) {
      const html = await render(params);
      expect(html).toContain("No ACRA data in Oakportal yet. Use Sync now to download it.");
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

  it("shows the Sync now button to people with acra:update", async () => {
    const html = await render({});
    expect(html).toContain("Sync now button");
    expect(html).not.toContain("Comes after launch");
  });

  it("shows no button, and points to an admin, to people without acra:update", async () => {
    state.canUpdate = false;
    const html = await render({});
    expect(html).not.toContain("Sync now button");
    expect(html).toContain("Ask an admin to run Sync now.");
  });

  it("shows a running sync in the subtitle and tells the button", async () => {
    state.sync = { lastStartedAt: new Date(), lockHeartbeatAt: new Date(), lastCompletedAt: null, entityCount: 0, lastError: null };
    const html = await render({});
    expect(html).toContain("sync running since");
    expect(html).toContain("running:true");
  });

  it("shows the last finished sync, and a failed one in plain words under the table", async () => {
    state.sync = { collectionLastUpdatedAt: "2026-11-26T10:00:00Z", lastStartedAt: null, lastCompletedAt: new Date("2026-11-27T03:00:00+08:00"), entityCount: 412, lastError: "ACRA did not answer" };
    const html = await render({});
    expect(html).toContain("last finished 27 Nov 2026, 03:00 · data as of 26 Nov 2026 · 412 entities");
    expect(html).toContain("The last sync did not finish: ACRA did not answer. The earlier records are kept.");
    expect(html).toContain("running:false");
    expect(html).toContain("Try Sync now again.");
  });

  it("tells a person without acra:update to ask an admin when the last sync failed", async () => {
    state.canUpdate = false;
    state.sync = { lastStartedAt: null, lastCompletedAt: new Date("2026-11-27T03:00:00+08:00"), entityCount: 4, lastError: "ACRA did not answer" };
    const html = await render({});
    expect(html).toContain("Ask an admin to run Sync now again.");
    expect(html).not.toContain("Try Sync now again.");
  });

  describe("after a run refused for a drop in records", () => {
    const refused = (extra: Record<string, unknown> = {}) => ({
      lastStartedAt: null,
      lastCompletedAt: new Date("2026-11-27T03:00:00+08:00"),
      entityCount: 4000,
      lastError: "The download held far fewer records than the copy on file, so nothing was replaced.",
      refusedDrops: [{ dataset: null, previous: 4000, kept: 1200 }],
      ...extra,
    });

    it("offers Accept the smaller register to people with acra:update, with both counts", async () => {
      state.sync = refused();
      const html = await render({});
      expect(html).toContain("The register on file had 4,000 records; the download kept 1,200.");
      expect(html).toContain("Accept the smaller register</button>");
      // The button carries the drops the page showed, so a click after a newer refusal is refused.
      expect(html).toContain("data-refusal=\"[{&quot;dataset&quot;:null,&quot;previous&quot;:4000,&quot;kept&quot;:1200}]\"");
    });

    // Regression: a dataset that fell to none kept had no counts and no button, and the page said to Sync now again.
    it("offers it for a dataset that kept none, and lists every drop", async () => {
      state.sync = refused({ refusedDrops: [{ dataset: "D", previous: 40, kept: 0 }, { dataset: "S", previous: 60, kept: 9 }] });
      const html = await render({});
      expect(html).toContain("Dataset D had 40 records; the download kept 0.");
      expect(html).toContain("Dataset S had 60 records; the download kept 9.");
      expect(html).toContain("Accept the smaller register</button>");
      expect(html).not.toContain("Try Sync now again.");
    });

    it("does not offer it to a person without acra:update, to a run that failed another way, or while a sync runs", async () => {
      state.canUpdate = false;
      state.sync = refused();
      expect(await render({})).not.toContain("Accept the smaller register</button>");
      state.canUpdate = true;
      state.sync = refused({ lastError: "ACRA did not answer", refusedDrops: null });
      expect(await render({})).not.toContain("Accept the smaller register</button>");
      state.sync = refused({ lockHeartbeatAt: new Date(), lastStartedAt: new Date() });
      expect(await render({})).not.toContain("Accept the smaller register</button>");
    });
  });

  it("hides the failure note while a new sync runs", async () => {
    state.sync = { lastStartedAt: new Date(), lockHeartbeatAt: new Date(), lastCompletedAt: new Date("2026-11-27T03:00:00+08:00"), entityCount: 4, lastError: "ACRA did not answer" };
    const html = await render({});
    expect(html).not.toContain("The last sync did not finish");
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
