import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Page from "./page";

const state = vi.hoisted(() => ({ hasData: false, found: [] as unknown[], total: 0, more: false, canUpdate: true, sync: null as unknown, entity: null as unknown, asked: [] as unknown[], looked: [] as string[] }));

vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({}) }));
vi.mock("@/server/acra/get-acra-sync-state", () => ({ getAcraSyncState: async () => state.sync }));
vi.mock("@/server/acra/search-acra-entities", () => ({
  ACRA_PAGE_SIZE: 50,
  searchAcraEntities: async (_ctx: unknown, input: { page: number }) => {
    state.asked.push(input);
    return { rows: state.found, total: state.total, more: state.more, page: Math.min(input.page, Math.max(1, Math.ceil(state.total / 50))) };
  },
}));
vi.mock("@/server/acra/get-acra-entity", () => ({ getAcraEntity: async (_ctx: unknown, uen: string) => (state.looked.push(uen), state.entity) }));
vi.mock("@/lib/permissions/has-permission", () => ({ hasPermission: async (_ctx: unknown, _r: string, action: string) => action === "update" && state.canUpdate }));
vi.mock("./_components/AcceptSmallerRegisterButton", () => ({ AcceptSmallerRegisterButton: (p: { refusal: string }) => <button data-refusal={p.refusal}>Accept the smaller register</button> }));
vi.mock("./_components/SyncNowButton", () => ({ SyncNowButton: (p: { running: boolean }) => <button>Sync now button running:{String(p.running)}</button> }));
vi.mock("@/server/acra/find-client-company-ids", () => ({ findClientCompanyIds: async () => new Map() }));
vi.mock("@/server/acra/has-acra-data", () => ({ hasAcraData: async () => state.hasData }));
vi.mock("./_components/AcraTable", () => ({
  AcraTable: (p: { emptyText: string; emptyHint?: string; rows: { href: string }[]; sort: { current?: unknown; baseHref: string } }) => (
    <div>{p.emptyText}|{p.emptyHint ?? ""}|rows:{p.rows.length}|sortbase:{p.sort.baseHref}|first:{p.rows[0]?.href ?? ""}</div>
  ),
}));
vi.mock("./_components/AcraProspectDialog", () => ({ AcraProspectDialog: (p: { name: string; closeHref: string }) => <p>dialog:{p.name}|close:{p.closeHref}</p> }));

async function render(params: Record<string, string>) {
  return renderToStaticMarkup(await Page({ searchParams: Promise.resolve(params) }));
}

beforeEach(() => {
  state.hasData = false;
  state.found = [];
  state.total = 0;
  state.more = false;
  state.asked = [];
  state.looked = [];
  state.entity = null;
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
    Array.from({ length: count }, (_, i) => ({
      uen: `T00${String(i).padStart(8, "0")}Z`,
      entityName: `Made up ${i}`,
      entityType: "LOCAL COMPANY",
      entityStatus: "Live",
      dataAsOf: "2026-12-01",
    }));

  it("shows a pager, not a first-50 note, with the page's range and the whole count", async () => {
    state.found = entities(50);
    state.total = 120;
    const html = await render({ page: "2" });
    expect(html).toContain("rows:50");
    expect(html).toContain("51-100 of 120");
    expect(html).toContain("page 2 of 3");
    expect(html).not.toContain("Showing the first");
  });

  it("says 2,000+ when the search count stopped at its cap, and shows no pager for one page", async () => {
    state.found = entities(50);
    state.total = 2000;
    state.more = true;
    const capped = await render({ q: "made" });
    expect(capped).toContain("of 2,000+ records");
    expect(capped).toContain("Showing the first 2,000 matches. Type more of the name or UEN to narrow it.");
    state.total = 30;
    state.more = false;
    const small = await render({});
    expect(small).not.toContain("page 1 of");
    expect(small).not.toContain("Showing the first 2,000 matches");
  });

  it("asks for the page and the order in the address, and ignores a column that cannot sort", async () => {
    state.total = 120;
    await render({ page: "3", sort: "accountDueDate", dir: "desc" });
    await render({ sort: "fye" });
    expect(state.asked).toEqual([
      { query: "", page: 3, sort: { key: "accountDueDate", dir: "desc" } },
      { query: "", page: 1, sort: undefined },
    ]);
  });

  it("keeps the page, order and search in a row's Add as prospect link, and the sort links drop the page", async () => {
    state.found = entities(2);
    state.total = 120;
    const html = await render({ q: "made", page: "2", sort: "entityStatus", dir: "desc" });
    expect(html).toContain("first:/acra?q=made&amp;sort=entityStatus&amp;dir=desc&amp;page=2&amp;add=T0000000000Z");
    expect(html).toContain("sortbase:/acra?q=made|");
  });

  // Regression: the dialog was looked up in the rows on screen, so a row on another page, or after a sort, opened nothing.
  it("opens the Add as prospect dialog for a UEN that is not among the rows on screen, with Close back to the same page", async () => {
    state.found = entities(1);
    state.total = 120;
    state.entity = { uen: "T9999999Z", entityName: "Made up elsewhere", entityType: "Local Company", entityStatus: "Live", companyTypeDescription: null, registrationIncorporateDate: null };
    const html = await render({ add: "T9999999Z", page: "2", sort: "uen" });
    expect(state.looked).toEqual(["T9999999Z"]);
    expect(html).toContain("dialog:Made up elsewhere|close:/acra?sort=uen&amp;page=2");
  });
});

describe("ACRA records page, pages", () => {
  it("offers a jump to a page over the matches of a search, and the page links keep the search", async () => {
    state.hasData = true;
    state.total = 2000;
    state.more = true;
    const html = await render({ q: "zz" });
    expect(html).toContain("of 2,000+ records");
    expect(html).toContain("Go to page");
    expect(html).toContain('href="/acra?q=zz&amp;page=2"');
  });

  // Regression: the file was always in name order, not the order on screen.
  it("exports in the order and search on screen, whatever the page", async () => {
    const html = await render({ q: "kopi", sort: "uen", dir: "desc", page: "2" });
    expect(html).toContain('href="/acra/export?q=kopi&amp;sort=uen&amp;dir=desc"');
    expect(await render({})).toContain('href="/acra/export"');
  });
});
