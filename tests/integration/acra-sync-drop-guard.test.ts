import "./load-test-env";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import { ACRA_DATASET_IDS, ACRA_METADATA_URL, ACRA_SYNC_GRANTS } from "@/server/acra/sync/acra-sync-config";
import { ACRA_MESSAGES } from "@/server/acra/sync/acra-sync-messages";
import { acceptSmallerAcraRegister } from "@/server/acra/sync/accept-smaller-acra-register";
import { readAcraRefusedDrops } from "@/server/acra/sync/read-acra-refused-drops";
import { syncAcraWorkspace } from "@/server/acra/sync/sync-acra-workspace";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeWorkspace } from "./helpers/make-workspace";

// Made-up data only; the datasets are served by a fetch mock and the test never reaches the network.
// The first 10 datasets hold 40 kept companies each (400 in all); the other 17 hold only a row that is not kept.
const DATE_ONE = "2026-12-01T00:00:00Z";
const DATE_TWO = "2026-12-08T00:00:00Z";
const COLUMNS = ["uen", "entity_name", "entity_status_description", "entity_type_description", "company_type_description", "registration_incorporation_date", "account_due_date", "annual_return_date"];
const FULL = 40;
const FILLER_ROW = ["2099000000Y", "ZZ UX TEST FILLER", "Live Company", "Sole Proprietorship", "Private", "01/02/2020", "na", "na"].join(",");

function csvOf(dataset: number, count: number): string {
  const rows = Array.from({ length: count }, (_, i) => {
    const uen = "20" + String(dataset).padStart(2, "0") + String(i).padStart(6, "0") + "K";
    return [uen, "ZZ UX TEST " + uen, "Live Company", "Local Company", "Private", "01/02/2020", "na", "na"].join(",");
  });
  return [COLUMNS.join(","), ...(count > 0 ? rows : [FILLER_ROW])].join("\r\n") + "\r\n";
}

// Rows each of the 10 datasets serves; a test changes some of them.
let counts: number[] = [];
let collectionUpdatedAt = DATE_ONE;
let failDataset = -1;
let failMetadata = false;

async function routeFetch(url: string): Promise<Response> {
  if (url === ACRA_METADATA_URL && failMetadata) return new Response("unavailable", { status: 503 });
  if (url === ACRA_METADATA_URL) return new Response(JSON.stringify({ data: { collectionMetadata: { lastUpdatedAt: collectionUpdatedAt } } }), { status: 200 });
  const initiate = /\/datasets\/(d_[a-f0-9]{32})\/initiate-download$/.exec(url);
  if (initiate) return new Response(JSON.stringify({ data: { status: "DOWNLOAD_READY", url: "https://files.data.gov.sg/" + initiate[1] + ".csv" } }), { status: 200 });
  const download = /^https:\/\/files\.data\.gov\.sg\/(d_[a-f0-9]{32})\.csv$/.exec(url);
  if (download) {
    const index = ACRA_DATASET_IDS.indexOf(download[1]!);
    if (index === failDataset) return new Response("unavailable", { status: 503 });
    return new Response(index < counts.length ? csvOf(index, counts[index]!) : csvOf(index, 0), { status: 200 });
  }
  throw new Error("unexpected fetch in test: " + url);
}

const workspaces: string[] = [];
async function newWorkspace(label: string) {
  const ws = await makeWorkspace(label);
  workspaces.push(ws.id);
  return { workspaceId: ws.id, ctx: makeSystemCtx(ws.id, "ACRA sync", ACRA_SYNC_GRANTS) };
}
const stateOf = (workspaceId: string) => db.acraSyncState.findFirstOrThrow({ where: { workspaceId, id: "main" } });
const entitiesOf = (workspaceId: string) => db.acraEntity.count({ where: { workspaceId } });
// What the page hands the accept action: the drops of the refusal on file.
const seenOf = async (workspaceId: string) => JSON.stringify(readAcraRefusedDrops((await stateOf(workspaceId)).refusedDrops));
const accept = async (workspaceId: string, ctx: ReturnType<typeof makeSystemCtx>) => acceptSmallerAcraRegister(ctx, await seenOf(workspaceId));

async function firstSync(label: string) {
  const made = await newWorkspace(label);
  expect((await syncAcraWorkspace(made.ctx, { force: true })).synced).toBe(true);
  expect(await entitiesOf(made.workspaceId)).toBe(400);
  return made;
}

beforeAll(() => {
  process.env.ACRA_SYNC_SLEEP_MS = "0";
});

beforeEach(() => {
  counts = Array.from({ length: 10 }, () => FULL);
  collectionUpdatedAt = DATE_ONE;
  failDataset = -1;
  failMetadata = false;
  vi.stubGlobal("fetch", vi.fn(async (input: RequestInfo | URL) => routeFetch(String(input))));
});

afterEach(() => {
  vi.unstubAllGlobals();
});

afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

describe("syncAcraWorkspace: one dataset cut down while the total stays high", () => {
  // Regression: with 27 datasets one cut to a few rows left the total above 90%, so its older rows were purged.
  it("is refused on a clean run, and the older rows stay", async () => {
    const { workspaceId, ctx } = await firstSync("acra-guard-clean");
    expect((await stateOf(workspaceId)).datasetCounts).toMatchObject({ [ACRA_DATASET_IDS[3]!]: FULL });
    collectionUpdatedAt = DATE_TWO;
    counts[3] = 3;

    const result = await syncAcraWorkspace(ctx, { force: true });

    expect(result.error).toBe(ACRA_MESSAGES.shrunk);
    expect(await entitiesOf(workspaceId)).toBe(400);
    const state = await stateOf(workspaceId);
    // The date is not saved, so the daily run does not call this up to date.
    expect(state.collectionLastUpdatedAt).toBe(DATE_ONE);
    expect(state).toMatchObject({ entityCount: 400, refusedDrops: [{ dataset: "D", previous: FULL, kept: 3 }] });
    expect((await syncAcraWorkspace(ctx)).error).toBe(ACRA_MESSAGES.shrunk);
  }, 180_000);

  it("is refused on the retry after a partial failure", async () => {
    const { workspaceId, ctx } = await firstSync("acra-guard-retry");
    collectionUpdatedAt = DATE_TWO;
    failDataset = 8;
    expect((await syncAcraWorkspace(ctx, { force: true })).error).toBe(ACRA_MESSAGES.download);
    failDataset = -1;
    counts[8] = 3;

    expect((await syncAcraWorkspace(ctx, { force: true })).error).toBe(ACRA_MESSAGES.shrunk);

    expect(await entitiesOf(workspaceId)).toBe(400);
    expect(await stateOf(workspaceId)).toMatchObject({ collectionLastUpdatedAt: DATE_ONE, refusedDrops: [{ dataset: "I", previous: FULL, kept: 3 }] });
  }, 180_000);

  it("lets a small dataset lose a few rows, and counts the new total for the next run", async () => {
    const { workspaceId, ctx } = await firstSync("acra-guard-allowance");
    collectionUpdatedAt = DATE_TWO;
    counts[3] = FULL - 10;

    expect((await syncAcraWorkspace(ctx, { force: true })).synced).toBe(true);

    expect(await entitiesOf(workspaceId)).toBe(390);
    expect((await stateOf(workspaceId)).datasetCounts).toMatchObject({ [ACRA_DATASET_IDS[3]!]: FULL - 10 });
  }, 180_000);
});

describe("accepting the smaller register", () => {
  it("goes refused, then accepted for one run, then back to normal", async () => {
    const { workspaceId, ctx } = await firstSync("acra-guard-accept");
    collectionUpdatedAt = DATE_TWO;
    counts[3] = 3;
    expect((await syncAcraWorkspace(ctx, { force: true })).error).toBe(ACRA_MESSAGES.shrunk);

    expect(await accept(workspaceId, ctx)).toMatchObject({ ok: true });
    const accepted = await stateOf(workspaceId);
    expect(accepted.smallerAccepted).toBe(true);
    const audit = await db.auditLog.findMany({ where: { workspaceId, action: "ACRA_SMALLER_REGISTER_ACCEPTED" } });
    expect(audit).toHaveLength(1);
    expect(audit[0]!.before).toEqual({ drops: [{ dataset: "D", recordsOnFile: FULL }] });
    expect(audit[0]!.after).toEqual({ drops: [{ dataset: "D", recordsInDownload: 3 }] });
    expect(audit[0]!.summary).toContain("40");
    expect(audit[0]!.summary).toContain("3 in the download");

    // The accepted run keeps the smaller dataset and drops the rows that are gone.
    expect((await syncAcraWorkspace(ctx)).synced).toBe(true);
    expect(await entitiesOf(workspaceId)).toBe(363);
    expect(await stateOf(workspaceId)).toMatchObject({ collectionLastUpdatedAt: DATE_TWO, smallerAccepted: false, refusedDrops: null, refusedCounts: null, entityCount: 363 });

    // It applied to that run only: a further cut is refused again, and the one after the accepted run compares with the new counts.
    collectionUpdatedAt = "2026-12-15T00:00:00Z";
    counts[5] = 3;
    expect((await syncAcraWorkspace(ctx, { force: true })).error).toBe(ACRA_MESSAGES.shrunk);
    counts[5] = FULL;
    expect((await syncAcraWorkspace(ctx, { force: true })).synced).toBe(true);
    expect(await entitiesOf(workspaceId)).toBe(363);
  }, 300_000);

  it("accepts a drop of the whole register that no single dataset shows (each is within the allowance)", async () => {
    const { workspaceId, ctx } = await firstSync("acra-guard-total");
    collectionUpdatedAt = DATE_TWO;
    counts = counts.map(() => FULL - 8);
    expect((await syncAcraWorkspace(ctx, { force: true })).error).toBe(ACRA_MESSAGES.shrunk);
    expect(await stateOf(workspaceId)).toMatchObject({ refusedDrops: [{ dataset: null, previous: 400, kept: 320 }] });

    expect(await accept(workspaceId, ctx)).toMatchObject({ ok: true });
    expect((await syncAcraWorkspace(ctx)).synced).toBe(true);
    expect(await entitiesOf(workspaceId)).toBe(320);
  }, 300_000);

  it("still refuses a download with no usable rows, and the acceptance is spent", async () => {
    const { workspaceId, ctx } = await firstSync("acra-guard-zero");
    collectionUpdatedAt = DATE_TWO;
    counts[3] = 3;
    await syncAcraWorkspace(ctx, { force: true });
    expect(await accept(workspaceId, ctx)).toMatchObject({ ok: true });

    counts = [];
    const result = await syncAcraWorkspace(ctx, { force: true });

    expect(result.error).toBe(ACRA_MESSAGES.noneKept);
    expect(await entitiesOf(workspaceId)).toBe(400);
    expect((await stateOf(workspaceId)).smallerAccepted).toBe(false);
  }, 180_000);

  it("is refused when nothing was refused, when the page is out of date, and while a sync is running", async () => {
    const { workspaceId, ctx } = await firstSync("acra-guard-refuse-accept");
    expect(await acceptSmallerAcraRegister(ctx, "[]")).toEqual({ ok: false, error: "There is no refused sync to accept." });
    collectionUpdatedAt = DATE_TWO;
    counts[3] = 3;
    await syncAcraWorkspace(ctx, { force: true });

    // A click on a page that showed another refusal changes nothing.
    const stale = JSON.stringify([{ dataset: "D", previous: FULL, kept: 4 }]);
    expect((await acceptSmallerAcraRegister(ctx, stale)).ok).toBe(false);
    expect((await stateOf(workspaceId)).smallerAccepted).toBe(false);

    await db.acraSyncState.updateMany({ where: { workspaceId, id: "main" }, data: { lockHeartbeatAt: new Date() } });
    expect((await accept(workspaceId, ctx)).ok).toBe(false);
    expect((await stateOf(workspaceId)).smallerAccepted).toBe(false);

    await db.acraSyncState.updateMany({ where: { workspaceId, id: "main" }, data: { lockHeartbeatAt: null } });
    expect((await accept(workspaceId, ctx)).ok).toBe(true);
    // Accepting again before the sync has started is harmless (a second click must not give an error).
    expect((await accept(workspaceId, ctx)).ok).toBe(true);
    expect((await stateOf(workspaceId)).smallerAccepted).toBe(true);
  }, 180_000);

  it("is refused without acra:update", async () => {
    const { workspaceId } = await firstSync("acra-guard-permission");
    const reader = makeSystemCtx(workspaceId, "ACRA reader", ["acra:read"]);
    await expect(acceptSmallerAcraRegister(reader, "[]")).rejects.toThrow();
  }, 180_000);
});

describe("accepting a smaller register on an unchanged collection date", () => {
  // Regression: the purge deleted only rows with another date, so accepting on the same date deleted nothing, entityCount stayed at the old
  // number while the dataset counts shrank, and the next Sync was refused again.
  it("deletes the rows the accepted run did not write, so the next run is not refused", async () => {
    const { workspaceId, ctx } = await firstSync("acra-guard-same-date");
    counts[3] = 3;
    expect((await syncAcraWorkspace(ctx, { force: true })).error).toBe(ACRA_MESSAGES.shrunk);
    expect(await entitiesOf(workspaceId)).toBe(400);

    expect((await accept(workspaceId, ctx)).ok).toBe(true);
    const accepted = await syncAcraWorkspace(ctx, { force: true });

    expect(accepted).toMatchObject({ synced: true, entityCount: 363 });
    expect(await entitiesOf(workspaceId)).toBe(363);
    expect(await stateOf(workspaceId)).toMatchObject({ entityCount: 363, collectionLastUpdatedAt: DATE_ONE, smallerAccepted: false });
    // Back to normal: the same download is not refused again.
    expect((await syncAcraWorkspace(ctx, { force: true })).synced).toBe(true);
    expect(await entitiesOf(workspaceId)).toBe(363);
  }, 300_000);

  it("deletes rows an earlier refused attempt wrote that the accepted download no longer has", async () => {
    const { workspaceId, ctx } = await firstSync("acra-guard-stray");
    collectionUpdatedAt = DATE_TWO;
    counts[3] = 3;
    expect((await syncAcraWorkspace(ctx, { force: true })).error).toBe(ACRA_MESSAGES.shrunk);
    expect((await accept(workspaceId, ctx)).ok).toBe(true);
    // The refused attempt wrote 3 rows of dataset D on the new date; D has none that are kept now.
    counts[3] = 0;

    expect((await syncAcraWorkspace(ctx, { force: true })).synced).toBe(true);

    expect(await entitiesOf(workspaceId)).toBe(360);
    expect(await db.acraEntity.count({ where: { workspaceId, uen: { startsWith: "2003" } } })).toBe(0);
  }, 300_000);

  // Regression: the nightly run saw the same date, called the register up to date, and cleared the refusal, so the button disappeared.
  it("keeps the refusal, and the acceptance, when the nightly run finds the register up to date", async () => {
    const { workspaceId, ctx } = await firstSync("acra-guard-nightly");
    counts[3] = 3;
    await syncAcraWorkspace(ctx, { force: true });
    const before = await stateOf(workspaceId);

    const nightly = await syncAcraWorkspace(ctx);

    expect(nightly).toMatchObject({ skipped: true, reason: "up-to-date" });
    const after = await stateOf(workspaceId);
    expect(after.refusedDrops).toEqual(before.refusedDrops);
    expect(after.lastError).toBe(ACRA_MESSAGES.shrunk);
    expect((await accept(workspaceId, ctx)).ok).toBe(true);
    expect((await syncAcraWorkspace(ctx)).skipped).toBe(true);
    expect((await stateOf(workspaceId)).smallerAccepted).toBe(true);
    expect((await syncAcraWorkspace(ctx, { force: true })).synced).toBe(true);
  }, 300_000);
});

describe("a dataset that falls to no kept rows", () => {
  // Regression: both the page and the accept service treated "kept 0" as "nothing was refused", so there was no button and Sync now was refused every time.
  it("is refused with its counts, accepted, and then synced", async () => {
    const { workspaceId, ctx } = await firstSync("acra-guard-dataset-zero");
    collectionUpdatedAt = DATE_TWO;
    counts[3] = 0;

    expect((await syncAcraWorkspace(ctx, { force: true })).error).toBe(ACRA_MESSAGES.shrunk);
    expect((await stateOf(workspaceId)).refusedDrops).toEqual([{ dataset: "D", previous: FULL, kept: 0 }]);
    expect((await syncAcraWorkspace(ctx, { force: true })).error).toBe(ACRA_MESSAGES.shrunk);

    expect((await accept(workspaceId, ctx)).ok).toBe(true);
    expect((await syncAcraWorkspace(ctx, { force: true })).synced).toBe(true);
    expect(await entitiesOf(workspaceId)).toBe(360);
    expect((await stateOf(workspaceId)).datasetCounts).toMatchObject({ [ACRA_DATASET_IDS[3]!]: 0 });
  }, 300_000);
});

describe("every drop is listed, and accepting does not switch the guard off", () => {
  it("lists the whole register and every dataset that fell", async () => {
    const { workspaceId, ctx } = await firstSync("acra-guard-list");
    collectionUpdatedAt = DATE_TWO;
    counts[3] = 3;
    counts[4] = 3;
    counts[5] = 3;

    await syncAcraWorkspace(ctx, { force: true });

    expect((await stateOf(workspaceId)).refusedDrops).toEqual([
      { dataset: null, previous: 400, kept: 289 },
      { dataset: "D", previous: FULL, kept: 3 },
      { dataset: "E", previous: FULL, kept: 3 },
      { dataset: "F", previous: FULL, kept: 3 },
    ]);
    expect((await accept(workspaceId, ctx)).ok).toBe(true);
    const audit = await db.auditLog.findFirstOrThrow({ where: { workspaceId, action: "ACRA_SMALLER_REGISTER_ACCEPTED" } });
    expect(audit.summary).toContain("dataset D");
    expect(audit.summary).toContain("dataset E");
    expect(audit.summary).toContain("dataset F");
    expect(audit.summary).toContain("the register: 400 records on file, 289 in the download");
  }, 300_000);

  // Regression: accepting skipped both drop checks for the whole next download, so a further drop in another dataset deleted its good rows.
  it("still refuses a new drop in another dataset in the accepted run, and keeps the older rows", async () => {
    const { workspaceId, ctx } = await firstSync("acra-guard-further-drop");
    collectionUpdatedAt = DATE_TWO;
    counts[3] = 3;
    await syncAcraWorkspace(ctx, { force: true });
    expect((await accept(workspaceId, ctx)).ok).toBe(true);
    counts[5] = 3;

    const result = await syncAcraWorkspace(ctx, { force: true });

    expect(result.error).toBe(ACRA_MESSAGES.shrunk);
    const state = await stateOf(workspaceId);
    // Every drop is measured against the 400 rows on file: D is listed again (it stays at 3), and the register shows 400 to 326.
    expect(state.refusedDrops).toEqual([
      { dataset: null, previous: 400, kept: 326 },
      { dataset: "D", previous: FULL, kept: 3 },
      { dataset: "F", previous: FULL, kept: 3 },
    ]);
    expect(state).toMatchObject({ collectionLastUpdatedAt: DATE_ONE, entityCount: 400, smallerAccepted: false });
    expect(await entitiesOf(workspaceId)).toBe(400);
    // Accepting this second refusal records the same counts, with D.
    expect((await accept(workspaceId, ctx)).ok).toBe(true);
    const audits = await db.auditLog.findMany({ where: { workspaceId, action: "ACRA_SMALLER_REGISTER_ACCEPTED" }, orderBy: { at: "asc" } });
    expect(audits).toHaveLength(2);
    expect(audits[1]!.summary).toContain("the register: 400 records on file, 326 in the download");
    expect(audits[1]!.summary).toContain("dataset D");
    expect(audits[1]!.summary).toContain("dataset F");
  }, 300_000);

  // Regression: the accepted run was checked against the refused run's counts for every dataset, so a dataset nobody was shown could fall too far.
  it("still refuses an unlisted dataset that falls more than 10% in the accepted run", async () => {
    counts[0] = 200;
    const { workspaceId, ctx } = await newWorkspace("acra-guard-unlisted");
    expect((await syncAcraWorkspace(ctx, { force: true })).synced).toBe(true);
    collectionUpdatedAt = DATE_TWO;
    counts[0] = 180;
    counts[3] = 3;
    await syncAcraWorkspace(ctx, { force: true });
    expect((await stateOf(workspaceId)).refusedDrops).toEqual(expect.not.arrayContaining([expect.objectContaining({ dataset: "A" })]));
    expect((await accept(workspaceId, ctx)).ok).toBe(true);
    counts[0] = 165;

    const result = await syncAcraWorkspace(ctx, { force: true });

    expect(result.error).toBe(ACRA_MESSAGES.shrunk);
    expect((await stateOf(workspaceId)).refusedDrops).toEqual(expect.arrayContaining([{ dataset: "A", previous: 200, kept: 165 }]));
    expect(await entitiesOf(workspaceId)).toBe(560);
  }, 300_000);

  // Regression: a failed date lookup cleared the refusal and the acceptance although nothing was imported.
  it("keeps a waiting refusal when the date lookup fails", async () => {
    const { workspaceId, ctx } = await firstSync("acra-guard-metadata-refusal");
    collectionUpdatedAt = DATE_TWO;
    counts[3] = 3;
    await syncAcraWorkspace(ctx, { force: true });
    const before = await stateOf(workspaceId);
    failMetadata = true;

    expect((await syncAcraWorkspace(ctx)).error).toBe(ACRA_MESSAGES.noDate);

    const after = await stateOf(workspaceId);
    expect(after.refusedDrops).toEqual(before.refusedDrops);
    expect(after.refusedCounts).toEqual(before.refusedCounts);
    expect(after.lastError).toBe(ACRA_MESSAGES.shrunk);
    failMetadata = false;
    expect((await accept(workspaceId, ctx)).ok).toBe(true);
  }, 300_000);

  it("keeps an acceptance that is waiting when the date lookup fails, and the next run uses it", async () => {
    const { workspaceId, ctx } = await firstSync("acra-guard-metadata-accepted");
    collectionUpdatedAt = DATE_TWO;
    counts[3] = 3;
    await syncAcraWorkspace(ctx, { force: true });
    expect((await accept(workspaceId, ctx)).ok).toBe(true);
    failMetadata = true;

    expect((await syncAcraWorkspace(ctx, { force: true })).error).toBe(ACRA_MESSAGES.noDate);

    expect(await stateOf(workspaceId)).toMatchObject({ smallerAccepted: true });
    expect((await stateOf(workspaceId)).refusedDrops).not.toBeNull();
    failMetadata = false;
    expect((await syncAcraWorkspace(ctx, { force: true })).synced).toBe(true);
  }, 300_000);

  it("keeps the older rows when an accepted run fails another way, and needs a new acceptance", async () => {
    const { workspaceId, ctx } = await firstSync("acra-guard-accepted-fails");
    collectionUpdatedAt = DATE_TWO;
    counts[3] = 3;
    await syncAcraWorkspace(ctx, { force: true });
    expect((await accept(workspaceId, ctx)).ok).toBe(true);
    failDataset = 8;

    expect((await syncAcraWorkspace(ctx, { force: true })).error).toBe(ACRA_MESSAGES.download);

    expect(await stateOf(workspaceId)).toMatchObject({ smallerAccepted: false, refusedDrops: null, entityCount: 400 });
    failDataset = -1;
    expect((await syncAcraWorkspace(ctx, { force: true })).error).toBe(ACRA_MESSAGES.shrunk);
  }, 300_000);
});
