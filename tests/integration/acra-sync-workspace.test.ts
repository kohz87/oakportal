import "./load-test-env";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import { encryptText } from "@/lib/crypto/encrypt-text";
import { PermissionError } from "@/lib/errors";
import { ACRA_METADATA_URL, ACRA_SYNC_GRANTS } from "@/server/acra/sync/acra-sync-config";
import { syncAcraWorkspace } from "@/server/acra/sync/sync-acra-workspace";
import { AcraLockLostError } from "@/server/acra/sync/acra-lock-lost-error";
import { ACRA_MESSAGES } from "@/server/acra/sync/acra-sync-messages";
import { claimAcraSyncLock } from "@/server/acra/sync/claim-acra-sync-lock";
import { commitAcraSnapshot } from "@/server/acra/sync/commit-acra-snapshot";
import { makeAcraLockBeat } from "@/server/acra/sync/make-acra-lock-beat";
import { releaseAcraSyncLock } from "@/server/acra/sync/release-acra-sync-lock";
import { writeAcraBatch } from "@/server/acra/sync/write-acra-batch";
import { updateCompaniesFromAcra } from "@/server/acra/sync/update-companies-from-acra";
import { writeAcraSyncState } from "@/server/acra/sync/write-acra-sync-state";
// The deadline reconcile is not under test here; the mock also shows whether the sync still held its lock while companies were updated.
const reconcile = vi.hoisted(() => ({ calls: [] as { workspaceId: string; lockRunId: string | null }[], read: undefined as undefined | ((workspaceId: string) => Promise<string | null>) }));
vi.mock("@/server/client-services/trigger-deadline-reconcile", () => ({
  triggerDeadlineReconcile: async (workspaceId: string) => {
    reconcile.calls.push({ workspaceId, lockRunId: reconcile.read ? await reconcile.read(workspaceId) : null });
  },
}));
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeWorkspace } from "./helpers/make-workspace";

// Made-up data only. The datasets are served by a fetch mock; the test never reaches the network.
const DATASET_A = "d_8575e84912df3c28995b8e6e0e05205a";
const DATASET_B = "d_3a3807c023c61ddfba947dc069eb53f2";
const FIRST_COLLECTION_UPDATED_AT = "2026-12-01T00:00:00Z";
const SECOND_COLLECTION_UPDATED_AT = "2026-12-08T00:00:00Z";
let collectionUpdatedAt = FIRST_COLLECTION_UPDATED_AT;
const COLUMNS = [
  "uen", "entity_name", "entity_status_description", "entity_type_description", "company_type_description",
  "registration_incorporation_date", "block", "street_name", "level_no", "unit_no", "building_name", "postal_code",
  "account_due_date", "annual_return_date", "primary_ssic_code", "primary_ssic_description",
];

// Each made-up row is written by column name, so every row has exactly one field per header column.
function fixtureRow(values: Record<string, string>): string {
  return COLUMNS.map((column) => values[column] ?? "").join(",");
}

const FIXTURE_ROWS = [
  fixtureRow({ uen: "2020000001A", entity_name: "ZZ UX TEST ONE PTE. LTD.", entity_status_description: "Live Company", entity_type_description: "Local Company", company_type_description: "Private", registration_incorporation_date: "01/02/2020", block: "10", street_name: "ZZ UX STREET", level_no: "05", unit_no: "01", building_name: "ZZ UX BUILDING", postal_code: "123456", account_due_date: "31/12/2027", annual_return_date: "30/06/2026", primary_ssic_code: "62010", primary_ssic_description: "Programming" }),
  fixtureRow({ uen: "2020000002B", entity_name: "ZZ UX TEST STRUCK PTE. LTD.", entity_status_description: "Struck Off", entity_type_description: "Local Company", company_type_description: "Private", registration_incorporation_date: "01/02/2020", annual_return_date: "na" }),
  fixtureRow({ uen: "2020000003C", entity_name: "ZZ UX TEST SOLE", entity_status_description: "Live Company", entity_type_description: "Sole Proprietorship", registration_incorporation_date: "01/02/2020", annual_return_date: "na" }),
  fixtureRow({ uen: "2020000004D", entity_name: "ZZ UX TEST CLIENT PTE. LTD.", entity_status_description: "Struck Off", entity_type_description: "Local Company", company_type_description: "Private", registration_incorporation_date: "01/02/2020", account_due_date: "na", annual_return_date: "na" }),
];

// 2,001 rows: one more than a batch, so the import writes a second batch.
const BULK_ROWS = Array.from({ length: 2001 }, (_, index) =>
  fixtureRow({ uen: "2031" + String(index).padStart(6, "0") + "Z", entity_name: "ZZ UX TEST BULK " + index, entity_status_description: "Live Company", entity_type_description: "Local Company", company_type_description: "Private", registration_incorporation_date: "01/02/2020", annual_return_date: "na" }),
);

const HEADER = COLUMNS.join(",");

function csvOf(rows: string[]): string {
  return [HEADER, ...rows].join("\r\n") + "\r\n";
}

// Every other dataset has one row that is not kept (a sole proprietorship), since a dataset with no rows at all is a failed download.
function fillerBody(datasetId: string): string {
  const uen = "2090" + datasetId.slice(2, 8).replace(/[^0-9]/g, "0") + "Y";
  return csvOf([fixtureRow({ uen, entity_name: "ZZ UX TEST FILLER", entity_status_description: "Live Company", entity_type_description: "Sole Proprietorship", registration_incorporation_date: "01/02/2020", annual_return_date: "na" })]);
}

const DEFAULT_A_BODY = csvOf([...FIXTURE_ROWS, ...BULK_ROWS]);
let datasetABody = DEFAULT_A_BODY;
let emptyDatasetB = false;
// Runs just before a dataset's CSV is served; a test uses it to look at the database in the middle of a sync.
let beforeDownload: ((datasetId: string) => Promise<void>) | null = null;

let failDatasetB = false;
let failWithMessage: string | null = null;
let fetchLog: { url: string; headers: Record<string, string> }[] = [];
const KEY = "ZZ-KEY-SECRET-123";

// Serves the metadata, initiate and poll calls, and the presigned CSV links. Any other URL throws, so an unexpected request fails the test.
async function routeFetch(url: string, headers: Record<string, string>): Promise<Response> {
  fetchLog.push({ url, headers });
  if (url === ACRA_METADATA_URL) {
    return new Response(JSON.stringify({ data: { collectionMetadata: { lastUpdatedAt: collectionUpdatedAt } } }), { status: 200 });
  }
  const initiate = /\/v1\/public\/api\/datasets\/(d_[a-f0-9]{32})\/initiate-download$/.exec(url);
  if (initiate) {
    const id = initiate[1]!;
    return new Response(JSON.stringify({ data: { status: "DOWNLOAD_READY", url: "https://files.data.gov.sg/" + id + ".csv" } }), { status: 200 });
  }
  const download = /^https:\/\/files\.data\.gov\.sg\/(d_[a-f0-9]{32})\.csv$/.exec(url);
  if (download) {
    const id = download[1]!;
    if (beforeDownload) await beforeDownload(id);
    if (id === DATASET_B && failWithMessage) throw new Error(failWithMessage);
    if (id === DATASET_B && failDatasetB) return new Response("unavailable", { status: 503 });
    if (id === DATASET_B && emptyDatasetB) return new Response(csvOf([]), { status: 200 });
    return new Response(id === DATASET_A ? datasetABody : fillerBody(id), { status: 200 });
  }
  throw new Error("unexpected fetch in test: " + url);
}

const workspaces: string[] = [];

async function newWorkspace(label: string): Promise<string> {
  const ws = await makeWorkspace(label);
  workspaces.push(ws.id);
  return ws.id;
}

beforeAll(() => {
  process.env.ACRA_SYNC_SLEEP_MS = "0";
});

beforeEach(() => {
  collectionUpdatedAt = FIRST_COLLECTION_UPDATED_AT;
  datasetABody = DEFAULT_A_BODY;
  emptyDatasetB = false;
  beforeDownload = null;
  reconcile.calls = [];
  reconcile.read = undefined;
  failDatasetB = false;
  failWithMessage = null;
  fetchLog = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => routeFetch(String(input), Object.fromEntries(new Headers(init?.headers).entries()))),
  );
});

// An ACRA connector with the given key, enabled unless a status is given. The key is made up.
async function addAcraConnector(workspaceId: string, apiKey: string, status: "ENABLED" | "DISABLED" = "ENABLED"): Promise<void> {
  await db.connector.create({
    data: {
      workspaceId,
      type: "ACRA",
      name: "data.gov.sg (made up)",
      provider: "data.gov.sg",
      status,
      configEncrypted: encryptText(JSON.stringify({ datasetId: DATASET_A, apiKey })),
    },
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

describe("syncAcraWorkspace", () => {
  it("imports the made-up register, keeps a workspace client's dead row, updates its dates with an audit entry, and leaves other workspaces alone", async () => {
    const workspaceId = await newWorkspace("acra-sync");
    const otherId = await newWorkspace("acra-sync-other");
    const client = await db.company.create({ data: { workspaceId, uen: "2020000004D", name: "ZZ UX TEST CLIENT PTE. LTD." } });
    const onFile = await db.company.create({ data: { workspaceId, uen: "2020000001A", name: "ZZ UX TEST ONE PTE. LTD." } });
    await db.acraEntity.create({
      data: { workspaceId: otherId, uen: "2020000001A", entityName: "ZZ UX TEST OTHER", entityStatus: "Live Company", entityType: "Local Company", dataAsOf: "2026-01-01" },
    });
    const ctx = makeSystemCtx(workspaceId, "ACRA sync", ACRA_SYNC_GRANTS);

    const result = await syncAcraWorkspace(ctx, { force: true });

    expect(result.error).toBeUndefined();
    expect(result.synced).toBe(true);
    expect(result.dataAsOf).toBe(collectionUpdatedAt);
    expect(result.entityCount).toBe(2 + BULK_ROWS.length);
    expect(result.companiesUpdated).toBe(1);
    // The ACRA page reports it: the count is saved with the state.
    expect((await db.acraSyncState.findFirstOrThrow({ where: { workspaceId, id: "main" } })).companiesUpdated).toBe(1);

    const rows = await db.acraEntity.findMany({ where: { workspaceId }, select: { uen: true, dataAsOf: true } });
    expect(rows.map((row) => row.uen).sort()).toEqual(["2020000001A", "2020000004D", ...BULK_ROWS.map((_, i) => "2031" + String(i).padStart(6, "0") + "Z")].sort());
    expect(rows.every((row) => row.dataAsOf === collectionUpdatedAt)).toBe(true);
    expect(await db.acraEntity.count({ where: { workspaceId: otherId } })).toBe(1);

    const updated = await db.company.findUniqueOrThrow({ where: { id: onFile.id } });
    expect(updated.lastArFiledDate?.toISOString()).toBe("2026-06-30T00:00:00.000Z");
    expect(updated.accountsDueDate?.toISOString()).toBe("2027-12-31T00:00:00.000Z");
    const untouched = await db.company.findUniqueOrThrow({ where: { id: client.id } });
    expect(untouched.lastArFiledDate).toBeNull();

    const audit = await db.auditLog.findMany({ where: { workspaceId, action: "COMPANY_UPDATED", resourceId: onFile.id } });
    expect(audit).toHaveLength(1);
    expect(audit[0]!.actorName).toBe("ACRA sync");
    expect(audit[0]!.after).toMatchObject({ lastArFiledDate: "2026-06-30T00:00:00.000Z", accountsDueDate: "2027-12-31T00:00:00.000Z" });
    expect(audit[0]!.before).toMatchObject({ lastArFiledDate: null, accountsDueDate: null });

    const state = await db.acraSyncState.findFirstOrThrow({ where: { workspaceId, id: "main" } });
    expect(state.collectionLastUpdatedAt).toBe(collectionUpdatedAt);
    expect(state.lastStartedAt).toBeNull();
    expect(state.lockRunId).toBeNull();
    expect(state.lockHeartbeatAt).toBeNull();
    expect(state.lastError).toBeNull();
  }, 120_000);

  it("skips when the stored collection time matches and the mirror has rows, and a forced run imports again", async () => {
    const workspaceId = await newWorkspace("acra-sync-skip");
    const ctx = makeSystemCtx(workspaceId, "ACRA sync", ACRA_SYNC_GRANTS);
    await syncAcraWorkspace(ctx, { force: true });

    fetchLog = [];
    const skipped = await syncAcraWorkspace(ctx);
    expect(skipped).toMatchObject({ synced: false, skipped: true, reason: "up-to-date" });
    expect(fetchLog.map((call) => call.url)).toEqual([ACRA_METADATA_URL]);

    fetchLog = [];
    const forced = await syncAcraWorkspace(ctx, { force: true });
    expect(forced.synced).toBe(true);
    expect(fetchLog.length).toBeGreaterThan(27);
  }, 120_000);

  it("does not start while another run holds the lock, and fetches nothing", async () => {
    const workspaceId = await newWorkspace("acra-sync-lock");
    await db.acraSyncState.create({ data: { workspaceId, id: "main", lockRunId: "other-run", lockHeartbeatAt: new Date(), lastStartedAt: new Date() } });
    const ctx = makeSystemCtx(workspaceId, "ACRA sync", ACRA_SYNC_GRANTS);

    const result = await syncAcraWorkspace(ctx, { force: true });

    expect(result).toMatchObject({ synced: false, skipped: true, reason: "lock" });
    expect(fetchLog).toEqual([]);
    expect((await db.acraSyncState.findFirstOrThrow({ where: { workspaceId, id: "main" } })).lockRunId).toBe("other-run");
  });

  it("lets exactly one of two simultaneous claims win when no sync has run yet", async () => {
    const workspaceId = await newWorkspace("acra-sync-race");
    const ctx = makeSystemCtx(workspaceId, "ACRA sync", ACRA_SYNC_GRANTS);
    const results = await Promise.all([claimAcraSyncLock(ctx), claimAcraSyncLock(ctx)]);
    expect(results.filter(Boolean)).toHaveLength(1);
  });

  it("keeps a lock whose heartbeat is 14 minutes old", async () => {
    const workspaceId = await newWorkspace("acra-sync-held");
    await db.acraSyncState.create({ data: { workspaceId, id: "main", lockRunId: "live", lockHeartbeatAt: new Date(Date.now() - 14 * 60 * 1000) } });
    expect(await claimAcraSyncLock(makeSystemCtx(workspaceId, "ACRA sync", ACRA_SYNC_GRANTS))).toBeNull();
  });

  // Regression: a restart during a sync blocked syncing for six hours. A run that stopped beating is free after 15 minutes.
  it("recovers after a killed run: a lock whose heartbeat is 16 minutes old is taken over and the sync completes", async () => {
    const workspaceId = await newWorkspace("acra-sync-stale");
    await db.acraSyncState.create({
      data: { workspaceId, id: "main", lockRunId: "killed-run", lockHeartbeatAt: new Date(Date.now() - 16 * 60 * 1000), lastStartedAt: new Date(Date.now() - 20 * 60 * 1000) },
    });
    const result = await syncAcraWorkspace(makeSystemCtx(workspaceId, "ACRA sync", ACRA_SYNC_GRANTS), { force: true });
    expect(result.synced).toBe(true);
    const state = await db.acraSyncState.findFirstOrThrow({ where: { workspaceId, id: "main" } });
    expect(state.lockRunId).toBeNull();
  }, 120_000);

  it("treats a lock left by the old rule (started, no heartbeat) as free", async () => {
    const workspaceId = await newWorkspace("acra-sync-legacy");
    await db.acraSyncState.create({ data: { workspaceId, id: "main", lastStartedAt: new Date() } });
    expect(await claimAcraSyncLock(makeSystemCtx(workspaceId, "ACRA sync", ACRA_SYNC_GRANTS))).not.toBeNull();
  });

  // Regression: a run that no longer owned the lock released the new owner's lock and could write its state and purge its rows.
  describe("a run that was taken over", () => {
    async function takenOver(label: string) {
      const workspaceId = await newWorkspace(label);
      const ctx = makeSystemCtx(workspaceId, "ACRA sync", ACRA_SYNC_GRANTS);
      const oldToken = (await claimAcraSyncLock(ctx))!;
      await db.acraSyncState.updateMany({ where: { workspaceId, id: "main" }, data: { lockHeartbeatAt: new Date(Date.now() - 20 * 60 * 1000) } });
      const newToken = (await claimAcraSyncLock(ctx))!;
      expect(newToken).not.toBe(oldToken);
      return { workspaceId, ctx, oldToken, newToken };
    }

    it("cannot release the new owner's lock", async () => {
      const { workspaceId, ctx, oldToken, newToken } = await takenOver("acra-sync-lost-release");
      await releaseAcraSyncLock(ctx, oldToken);
      expect((await db.acraSyncState.findFirstOrThrow({ where: { workspaceId, id: "main" } })).lockRunId).toBe(newToken);
      expect(await claimAcraSyncLock(ctx)).toBeNull();
      await releaseAcraSyncLock(ctx, newToken);
      expect((await db.acraSyncState.findFirstOrThrow({ where: { workspaceId, id: "main" } })).lockRunId).toBeNull();
    });

    it("cannot write the state or beat", async () => {
      const { workspaceId, ctx, oldToken, newToken } = await takenOver("acra-sync-lost-write");
      await expect(writeAcraSyncState(ctx, oldToken, { lastError: "old run" })).rejects.toBeInstanceOf(AcraLockLostError);
      await expect(makeAcraLockBeat(ctx, oldToken)()).rejects.toBeInstanceOf(AcraLockLostError);
      await expect(makeAcraLockBeat(ctx, newToken)()).resolves.toBeUndefined();
      expect((await db.acraSyncState.findFirstOrThrow({ where: { workspaceId, id: "main" } })).lastError).toBeNull();
    });

    it("cannot write a batch: the new run's rows are not replaced or deleted", async () => {
      const { workspaceId, ctx, oldToken, newToken } = await takenOver("acra-sync-lost-batch");
      await db.acraEntity.create({ data: { workspaceId, uen: "ZZ0000002B", entityName: "ZZ UX TEST NEW", entityStatus: "Live Company", entityType: "Local Company", dataAsOf: SECOND_COLLECTION_UPDATED_AT } });
      const oldRow = { uen: "ZZ0000002B", entityName: "ZZ UX TEST OLD", entityStatus: "Live Company", entityType: "Local Company", dataAsOf: FIRST_COLLECTION_UPDATED_AT } as Parameters<typeof writeAcraBatch>[2][number];
      await expect(writeAcraBatch(ctx, oldToken, [oldRow])).rejects.toBeInstanceOf(AcraLockLostError);
      const rows = await db.acraEntity.findMany({ where: { workspaceId } });
      expect(rows.map((row) => [row.uen, row.entityName, row.dataAsOf])).toEqual([["ZZ0000002B", "ZZ UX TEST NEW", SECOND_COLLECTION_UPDATED_AT]]);
      // The owner's own batch goes through, and counts as its heartbeat.
      await writeAcraBatch(ctx, newToken, [{ ...oldRow, entityName: "ZZ UX TEST NEW AGAIN", dataAsOf: SECOND_COLLECTION_UPDATED_AT }]);
      expect((await db.acraEntity.findFirstOrThrow({ where: { workspaceId } })).entityName).toBe("ZZ UX TEST NEW AGAIN");
    });

    it("cannot purge: the new run's rows and the state stay", async () => {
      const { workspaceId, ctx, oldToken } = await takenOver("acra-sync-lost-purge");
      await db.acraEntity.createMany({
        data: [
          { workspaceId, uen: "ZZ0000001A", entityName: "ZZ UX TEST OLD", entityStatus: "Live Company", entityType: "Local Company", dataAsOf: FIRST_COLLECTION_UPDATED_AT },
          { workspaceId, uen: "ZZ0000002B", entityName: "ZZ UX TEST NEW", entityStatus: "Live Company", entityType: "Local Company", dataAsOf: SECOND_COLLECTION_UPDATED_AT },
        ],
      });
      await expect(commitAcraSnapshot(ctx, oldToken, SECOND_COLLECTION_UPDATED_AT, { [DATASET_A]: 2 })).rejects.toBeInstanceOf(AcraLockLostError);
      expect(await db.acraEntity.count({ where: { workspaceId } })).toBe(2);
      expect((await db.acraSyncState.findFirstOrThrow({ where: { workspaceId, id: "main" } })).collectionLastUpdatedAt).toBeNull();
    });
  });

  it("refreshes the heartbeat during the run, between datasets", async () => {
    const workspaceId = await newWorkspace("acra-sync-beat");
    const ctx = makeSystemCtx(workspaceId, "ACRA sync", ACRA_SYNC_GRANTS);
    const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000);
    const seen: Date[] = [];
    beforeDownload = async (datasetId) => {
      const state = await db.acraSyncState.findFirstOrThrow({ where: { workspaceId, id: "main" } });
      // The first dataset: age the heartbeat. Later ones must find it refreshed by the run.
      if (datasetId === DATASET_A) await db.acraSyncState.updateMany({ where: { workspaceId, id: "main" }, data: { lockHeartbeatAt: tenMinutesAgo } });
      else if (datasetId === DATASET_B) seen.push(state.lockHeartbeatAt!);
    };
    await syncAcraWorkspace(ctx, { force: true });
    expect(seen).toHaveLength(1);
    expect(seen[0]!.getTime()).toBeGreaterThan(Date.now() - 60 * 1000);
  }, 120_000);

  it("holds the lock through the company update and frees it after", async () => {
    const workspaceId = await newWorkspace("acra-sync-hold");
    await db.company.create({ data: { workspaceId, uen: "2020000001A", name: "ZZ UX TEST ONE PTE. LTD." } });
    reconcile.read = async (id) => (await db.acraSyncState.findFirstOrThrow({ where: { workspaceId: id, id: "main" } })).lockRunId;
    const result = await syncAcraWorkspace(makeSystemCtx(workspaceId, "ACRA sync", ACRA_SYNC_GRANTS), { force: true });
    expect(result.companiesUpdated).toBe(1);
    expect(reconcile.calls).toHaveLength(1);
    expect(reconcile.calls[0]!.lockRunId).not.toBeNull();
    expect((await db.acraSyncState.findFirstOrThrow({ where: { workspaceId, id: "main" } })).lockRunId).toBeNull();
  }, 120_000);

  it("saves the failure as a fixed plain message, releases the lock, and keeps the old rows when one dataset fails", async () => {
    const workspaceId = await newWorkspace("acra-sync-fail");
    const ctx = makeSystemCtx(workspaceId, "ACRA sync", ACRA_SYNC_GRANTS);
    await syncAcraWorkspace(ctx, { force: true });
    const before = await db.acraEntity.count({ where: { workspaceId } });
    expect(before).toBeGreaterThan(0);

    failDatasetB = true;
    const result = await syncAcraWorkspace(ctx, { force: true });

    expect(result.synced).toBe(false);
    expect(result.error).toBe(ACRA_MESSAGES.download);
    const state = await db.acraSyncState.findFirstOrThrow({ where: { workspaceId, id: "main" } });
    expect(state.lastError).toBe(ACRA_MESSAGES.download);
    expect(state.lastError).not.toContain("503");
    expect(state.lastError).not.toContain(DATASET_B);
    expect(state.lastStartedAt).toBeNull();
    expect(state.lockRunId).toBeNull();
    expect(await db.acraEntity.count({ where: { workspaceId } })).toBe(before);
  }, 120_000);

  // Regression: the purge was untested, since every run used the same collection time.
  it("keeps the older snapshot's rows when a newer sync fails, and drops them when a newer sync succeeds", async () => {
    const workspaceId = await newWorkspace("acra-sync-purge");
    const ctx = makeSystemCtx(workspaceId, "ACRA sync", ACRA_SYNC_GRANTS);
    await syncAcraWorkspace(ctx, { force: true });
    const stampsOf = async () => (await db.acraEntity.findMany({ where: { workspaceId }, select: { uen: true, dataAsOf: true } }));
    expect((await stampsOf()).every((row) => row.dataAsOf === FIRST_COLLECTION_UPDATED_AT)).toBe(true);

    // The newer collection no longer has the first made-up company (and has a new one), but one dataset fails mid-way.
    collectionUpdatedAt = SECOND_COLLECTION_UPDATED_AT;
    datasetABody = csvOf([FIXTURE_ROWS[0]!.replace("2020000001A", "2020000009Q").replace("ONE", "NINE"), ...BULK_ROWS.slice(0, 3000)]);
    failDatasetB = true;
    const failed = await syncAcraWorkspace(ctx, { force: true });
    expect(failed.error).toBe(ACRA_MESSAGES.download);
    const afterFailure = await stampsOf();
    expect(afterFailure.some((row) => row.uen === "2020000001A" && row.dataAsOf === FIRST_COLLECTION_UPDATED_AT)).toBe(true);
    expect((await db.acraSyncState.findFirstOrThrow({ where: { workspaceId, id: "main" } })).collectionLastUpdatedAt).toBe(FIRST_COLLECTION_UPDATED_AT);

    failDatasetB = false;
    const done = await syncAcraWorkspace(ctx, { force: true });
    expect(done.synced).toBe(true);
    const afterSuccess = await stampsOf();
    expect(afterSuccess.every((row) => row.dataAsOf === SECOND_COLLECTION_UPDATED_AT)).toBe(true);
    expect(afterSuccess.some((row) => row.uen === "2020000001A")).toBe(false);
    expect(afterSuccess.some((row) => row.uen === "2020000009Q")).toBe(true);
    expect((await db.acraSyncState.findFirstOrThrow({ where: { workspaceId, id: "main" } })).collectionLastUpdatedAt).toBe(SECOND_COLLECTION_UPDATED_AT);
  }, 120_000);

  // Regression: an empty download imported zero rows without error and the purge then deleted that letter's older rows.
  it("fails an empty dataset and keeps the older rows", async () => {
    const workspaceId = await newWorkspace("acra-sync-empty");
    const ctx = makeSystemCtx(workspaceId, "ACRA sync", ACRA_SYNC_GRANTS);
    await syncAcraWorkspace(ctx, { force: true });
    const before = await db.acraEntity.count({ where: { workspaceId } });

    collectionUpdatedAt = SECOND_COLLECTION_UPDATED_AT;
    emptyDatasetB = true;
    const result = await syncAcraWorkspace(ctx, { force: true });

    expect(result.error).toBe(ACRA_MESSAGES.empty);
    // The datasets imported before the empty one restamped their rows; nothing was deleted, and the saved state is the old one.
    expect(await db.acraEntity.count({ where: { workspaceId } })).toBe(before);
    expect((await db.acraSyncState.findFirstOrThrow({ where: { workspaceId, id: "main" } })).collectionLastUpdatedAt).toBe(FIRST_COLLECTION_UPDATED_AT);
  }, 120_000);

  it("refuses a snapshot far smaller than the one on file, and keeps the older rows", async () => {
    const workspaceId = await newWorkspace("acra-sync-shrunk");
    const ctx = makeSystemCtx(workspaceId, "ACRA sync", ACRA_SYNC_GRANTS);
    await syncAcraWorkspace(ctx, { force: true });
    const before = await db.acraEntity.count({ where: { workspaceId } });

    collectionUpdatedAt = SECOND_COLLECTION_UPDATED_AT;
    datasetABody = csvOf(BULK_ROWS.slice(0, 20));
    const result = await syncAcraWorkspace(ctx, { force: true });

    expect(result.error).toBe(ACRA_MESSAGES.shrunk);
    // Only the 20 rows of the small snapshot were restamped; the rest of the older rows are still there.
    expect(await db.acraEntity.count({ where: { workspaceId } })).toBe(before);
    expect(await db.acraEntity.count({ where: { workspaceId, dataAsOf: FIRST_COLLECTION_UPDATED_AT } })).toBe(before - 20);
    const state = await db.acraSyncState.findFirstOrThrow({ where: { workspaceId, id: "main" } });
    expect(state.collectionLastUpdatedAt).toBe(FIRST_COLLECTION_UPDATED_AT);
    expect(state.entityCount).toBe(before);
  }, 120_000);

  // Regression: a company added (or one that failed) after a sync was missed on every up-to-date night.
  it("updates companies on the up-to-date path too", async () => {
    const workspaceId = await newWorkspace("acra-sync-late-company");
    const ctx = makeSystemCtx(workspaceId, "ACRA sync", ACRA_SYNC_GRANTS);
    await syncAcraWorkspace(ctx, { force: true });
    const late = await db.company.create({ data: { workspaceId, uen: "2020000001A", name: "ZZ UX TEST ONE PTE. LTD." } });

    fetchLog = [];
    const result = await syncAcraWorkspace(ctx);

    expect(result).toMatchObject({ synced: false, skipped: true, reason: "up-to-date", companiesUpdated: 1 });
    expect(fetchLog.map((call) => call.url)).toEqual([ACRA_METADATA_URL]);
    expect((await db.company.findUniqueOrThrow({ where: { id: late.id } })).lastArFiledDate?.toISOString()).toBe("2026-06-30T00:00:00.000Z");
    const saved = await db.acraSyncState.findFirstOrThrow({ where: { workspaceId, id: "main" } });
    expect(saved.lockRunId).toBeNull();
    expect(saved.companiesUpdated).toBe(1);

    // Regression: a later run that changes nothing must not overwrite the count with 0 (the page would read as if the data changed nothing).
    await syncAcraWorkspace(ctx);
    expect((await db.acraSyncState.findFirstOrThrow({ where: { workspaceId, id: "main" } })).companiesUpdated).toBe(1);
  }, 120_000);

  // Regression: a date a person entered between the read and the update was overwritten.
  it("never moves a date backward, even when a person enters a later one after the companies were read", async () => {
    const workspaceId = await newWorkspace("acra-sync-forward");
    const ctx = makeSystemCtx(workspaceId, "ACRA sync", ACRA_SYNC_GRANTS);
    await syncAcraWorkspace(ctx, { force: true });
    const company = await db.company.create({ data: { workspaceId, uen: "2020000001A", name: "ZZ UX TEST ONE PTE. LTD.", lastArFiledDate: new Date("2026-01-15T00:00:00.000Z") } });
    const personDate = new Date("2026-11-20T00:00:00.000Z");

    // The beat runs after the companies were read and before the first update: a person saves a later date in that gap.
    const updated = await updateCompaniesFromAcra(ctx, async () => {
      await db.company.update({ where: { id: company.id }, data: { lastArFiledDate: personDate } });
    });

    const after = await db.company.findUniqueOrThrow({ where: { id: company.id } });
    expect(after.lastArFiledDate?.toISOString()).toBe(personDate.toISOString());
    // The accounts due date was still empty, so that one moved, and the company counts as changed.
    expect(after.accountsDueDate?.toISOString()).toBe("2027-12-31T00:00:00.000Z");
    expect(updated).toBe(1);
    const audit = await db.auditLog.findMany({ where: { workspaceId, action: "COMPANY_UPDATED", resourceId: company.id } });
    expect(audit).toHaveLength(1);
    // The entry names only the field ACRA changed, not the person's later date.
    expect(audit[0]!.before).toEqual({ accountsDueDate: null });
    expect(audit[0]!.after).toEqual({ accountsDueDate: "2027-12-31T00:00:00.000Z" });
  }, 120_000);

  it("writes no audit entry and no reconcile when nothing moved", async () => {
    const workspaceId = await newWorkspace("acra-sync-nochange");
    const ctx = makeSystemCtx(workspaceId, "ACRA sync", ACRA_SYNC_GRANTS);
    await syncAcraWorkspace(ctx, { force: true });
    const company = await db.company.create({
      data: { workspaceId, uen: "2020000001A", name: "ZZ UX TEST ONE PTE. LTD.", lastArFiledDate: new Date("2026-06-30T00:00:00.000Z"), accountsDueDate: new Date("2027-12-31T00:00:00.000Z") },
    });
    reconcile.calls = [];
    expect(await updateCompaniesFromAcra(ctx)).toBe(0);
    expect(await db.auditLog.count({ where: { workspaceId, action: "COMPANY_UPDATED", resourceId: company.id } })).toBe(0);
    expect(reconcile.calls).toEqual([]);
  }, 120_000);

  it("sends the connector key to the API calls only, not to the download links", async () => {
    const workspaceId = await newWorkspace("acra-sync-key");
    await addAcraConnector(workspaceId, KEY);
    const result = await syncAcraWorkspace(makeSystemCtx(workspaceId, "ACRA sync", ACRA_SYNC_GRANTS), { force: true });

    expect(result.error).toBeUndefined();
    const metadata = fetchLog.find((call) => call.url === ACRA_METADATA_URL);
    const initiate = fetchLog.find((call) => call.url.endsWith("/initiate-download"));
    expect(metadata?.headers["x-api-key"]).toBe(KEY);
    expect(initiate?.headers["x-api-key"]).toBe(KEY);
    const downloads = fetchLog.filter((call) => call.url.startsWith("https://files.data.gov.sg/"));
    expect(downloads).toHaveLength(27);
    expect(downloads.every((call) => call.headers["x-api-key"] === undefined)).toBe(true);
  }, 120_000);

  it("sends no key when the ACRA connector is disabled", async () => {
    const workspaceId = await newWorkspace("acra-sync-disabled");
    await addAcraConnector(workspaceId, KEY, "DISABLED");
    await syncAcraWorkspace(makeSystemCtx(workspaceId, "ACRA sync", ACRA_SYNC_GRANTS), { force: true });
    expect(fetchLog.some((call) => call.headers["x-api-key"] !== undefined)).toBe(false);
  }, 120_000);

  it("keeps the connector key and the error detail out of the saved error", async () => {
    const workspaceId = await newWorkspace("acra-sync-key-error");
    await addAcraConnector(workspaceId, KEY);
    failWithMessage = "download failed with key " + KEY;
    const result = await syncAcraWorkspace(makeSystemCtx(workspaceId, "ACRA sync", ACRA_SYNC_GRANTS), { force: true });

    expect(result.error).toBe(ACRA_MESSAGES.download);
    const state = await db.acraSyncState.findFirstOrThrow({ where: { workspaceId, id: "main" } });
    expect(state.lastError).toBe(ACRA_MESSAGES.download);
    expect(state.lastError).not.toContain(KEY);
  }, 120_000);

  it("refuses a caller without acra:update", async () => {
    const workspaceId = await newWorkspace("acra-sync-denied");
    await expect(syncAcraWorkspace(makeSystemCtx(workspaceId, "nobody"), { force: true })).rejects.toBeInstanceOf(PermissionError);
    expect(fetchLog).toEqual([]);
  });
});
