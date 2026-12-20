import "./load-test-env";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import { ACRA_DATASET_IDS, ACRA_METADATA_URL, ACRA_SYNC_GRANTS } from "@/server/acra/sync/acra-sync-config";
import { ACRA_MESSAGES } from "@/server/acra/sync/acra-sync-messages";
import { claimAcraSyncLock } from "@/server/acra/sync/claim-acra-sync-lock";
import { syncAcraWorkspace } from "@/server/acra/sync/sync-acra-workspace";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeWorkspace } from "./helpers/make-workspace";

// Made-up data only. The datasets are served by a fetch mock; the test never reaches the network.
// The first and the last dataset each hold 300 kept companies. The 25 between hold only a row that is not kept.
const FIRST = ACRA_DATASET_IDS[0]!;
const SECOND = ACRA_DATASET_IDS[1]!;
const LAST = ACRA_DATASET_IDS[ACRA_DATASET_IDS.length - 1]!;
const DATE_ONE = "2026-12-01T00:00:00Z";
const DATE_TWO = "2026-12-08T00:00:00Z";
const COLUMNS = ["uen", "entity_name", "entity_status_description", "entity_type_description", "company_type_description", "registration_incorporation_date", "account_due_date", "annual_return_date"];

function row(uen: string, type: string): string {
  return [uen, "ZZ UX TEST " + uen, "Live Company", type, "Private", "01/02/2020", "na", "na"].join(",");
}

function csv(rows: string[]): string {
  return [COLUMNS.join(","), ...rows].join("\r\n") + "\r\n";
}

function keptRows(prefix: string, count: number): string[] {
  return Array.from({ length: count }, (_, index) => row(prefix + String(index).padStart(6, "0") + "K", "Local Company"));
}

const FILLER = csv([row("2099000000Y", "Sole Proprietorship")]);
let collectionUpdatedAt = DATE_ONE;
let firstBody = csv(keptRows("2041", 300));
let lastBody = csv(keptRows("2042", 300));
let failLast = false;
let beforeDownload: ((datasetId: string) => Promise<void>) | null = null;

async function routeFetch(url: string): Promise<Response> {
  if (url === ACRA_METADATA_URL) return new Response(JSON.stringify({ data: { collectionMetadata: { lastUpdatedAt: collectionUpdatedAt } } }), { status: 200 });
  const initiate = /\/datasets\/(d_[a-f0-9]{32})\/initiate-download$/.exec(url);
  if (initiate) return new Response(JSON.stringify({ data: { status: "DOWNLOAD_READY", url: "https://files.data.gov.sg/" + initiate[1] + ".csv" } }), { status: 200 });
  const download = /^https:\/\/files\.data\.gov\.sg\/(d_[a-f0-9]{32})\.csv$/.exec(url);
  if (download) {
    const id = download[1]!;
    if (beforeDownload) await beforeDownload(id);
    if (id === LAST && failLast) return new Response("unavailable", { status: 503 });
    return new Response(id === FIRST ? firstBody : id === LAST ? lastBody : FILLER, { status: 200 });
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

beforeAll(() => {
  process.env.ACRA_SYNC_SLEEP_MS = "0";
});

beforeEach(() => {
  collectionUpdatedAt = DATE_ONE;
  firstBody = csv(keptRows("2041", 300));
  lastBody = csv(keptRows("2042", 300));
  failLast = false;
  beforeDownload = null;
  vi.stubGlobal("fetch", vi.fn(async (input: RequestInfo | URL) => routeFetch(String(input))));
});

afterEach(() => {
  vi.unstubAllGlobals();
});

afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

describe("syncAcraWorkspace: a run that loses its lock", () => {
  // The old run is stopped at its next heartbeat, writes nothing more, saves no state and frees nothing of the new owner's.
  it("stops when another run takes the lock during a download, and leaves the new owner's lock and the state alone", async () => {
    const { workspaceId, ctx } = await newWorkspace("acra-retry-takeover");
    let newToken: string | null = null;
    beforeDownload = async (datasetId) => {
      if (datasetId !== SECOND || newToken) return;
      await db.acraSyncState.updateMany({ where: { workspaceId, id: "main" }, data: { lockHeartbeatAt: new Date(Date.now() - 20 * 60 * 1000) } });
      newToken = await claimAcraSyncLock(ctx);
    };

    const result = await syncAcraWorkspace(ctx, { force: true });

    expect(newToken).not.toBeNull();
    expect(result).toMatchObject({ synced: false, skipped: false, error: ACRA_MESSAGES.generic });
    const state = await stateOf(workspaceId);
    expect(state.lockRunId).toBe(newToken);
    expect(state.lastError).toBeNull();
    expect(state.collectionLastUpdatedAt).toBeNull();
    expect(state.lastCompletedAt).toBeNull();
    // Only the first dataset was written before the takeover; nothing was purged or counted.
    expect(await db.acraEntity.count({ where: { workspaceId } })).toBe(300);
    expect(state.entityCount).toBe(0);
  }, 120_000);
});

describe("syncAcraWorkspace: a download that is much smaller than the copy on file", () => {
  async function firstSync(label: string) {
    const made = await newWorkspace(label);
    expect((await syncAcraWorkspace(made.ctx, { force: true })).synced).toBe(true);
    expect(await db.acraEntity.count({ where: { workspaceId: made.workspaceId } })).toBe(600);
    return made;
  }

  // Regression: the count included rows of an earlier failed attempt, and the 50% limit let a cut-down file through.
  it("is refused on the retry after a partial failure, and the older rows stay", async () => {
    const { workspaceId, ctx } = await firstSync("acra-retry-partial");
    collectionUpdatedAt = DATE_TWO;
    failLast = true;
    expect((await syncAcraWorkspace(ctx, { force: true })).error).toBe(ACRA_MESSAGES.download);
    // The first dataset's 300 rows are already restamped with the new date.
    expect(await db.acraEntity.count({ where: { workspaceId, dataAsOf: DATE_TWO } })).toBe(300);

    failLast = false;
    lastBody = csv(keptRows("2042", 10));
    const retry = await syncAcraWorkspace(ctx, { force: true });

    expect(retry.error).toBe(ACRA_MESSAGES.shrunk);
    expect(await db.acraEntity.count({ where: { workspaceId } })).toBe(600);
    const state = await stateOf(workspaceId);
    expect(state.collectionLastUpdatedAt).toBe(DATE_ONE);
    expect(state.entityCount).toBe(600);
    expect(state.lockRunId).toBeNull();

    // A complete download on the next try goes through.
    lastBody = csv(keptRows("2042", 300));
    expect((await syncAcraWorkspace(ctx, { force: true })).synced).toBe(true);
    expect((await stateOf(workspaceId)).collectionLastUpdatedAt).toBe(DATE_TWO);
  }, 180_000);

  // Regression: on an unchanged date every stored row already counted as new, so the check never triggered.
  it("is refused on a forced run with an unchanged date", async () => {
    const { workspaceId, ctx } = await firstSync("acra-retry-same-date");
    lastBody = csv(keptRows("2042", 10));

    const result = await syncAcraWorkspace(ctx, { force: true });

    expect(result.error).toBe(ACRA_MESSAGES.shrunk);
    expect(await db.acraEntity.count({ where: { workspaceId } })).toBe(600);
    expect((await stateOf(workspaceId)).lastError).toBe(ACRA_MESSAGES.shrunk);
  }, 120_000);

  it("is refused when both letters lose a fifth of their rows, since the total falls under 90%", async () => {
    const { workspaceId, ctx } = await firstSync("acra-retry-fifth");
    collectionUpdatedAt = DATE_TWO;
    firstBody = csv(keptRows("2041", 180));
    lastBody = csv(keptRows("2042", 180));
    expect((await syncAcraWorkspace(ctx, { force: true })).error).toBe(ACRA_MESSAGES.shrunk);
    expect(await db.acraEntity.count({ where: { workspaceId } })).toBe(600);
  }, 120_000);

  it("accepts a register that shrank a little, and drops the rows that are gone", async () => {
    const { workspaceId, ctx } = await firstSync("acra-retry-small-drop");
    collectionUpdatedAt = DATE_TWO;
    lastBody = csv(keptRows("2042", 290));
    expect((await syncAcraWorkspace(ctx, { force: true })).synced).toBe(true);
    expect(await db.acraEntity.count({ where: { workspaceId } })).toBe(590);
  }, 120_000);
});

describe("syncAcraWorkspace: a first sync that keeps no rows", () => {
  // Regression: with no previous count there was nothing to compare, so an all-filtered download was reported as a finished sync.
  it("fails and saves no completed state", async () => {
    const { workspaceId, ctx } = await newWorkspace("acra-retry-none");
    firstBody = FILLER;
    lastBody = FILLER;

    const result = await syncAcraWorkspace(ctx, { force: true });

    expect(result).toMatchObject({ synced: false, error: ACRA_MESSAGES.noneKept });
    const state = await stateOf(workspaceId);
    expect(state.lastCompletedAt).toBeNull();
    expect(state.collectionLastUpdatedAt).toBeNull();
    expect(state.lockRunId).toBeNull();
  }, 120_000);
});
