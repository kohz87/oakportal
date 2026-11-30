import "./load-test-env";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { PrismaClient } from "@/generated/prisma/client";
import { decryptText } from "@/lib/crypto/decrypt-text";
import { PermissionError, ValidationError } from "@/lib/errors";
import { SCORE_WORK_KINDS } from "@/lib/score/trigger-kinds";
import { askScore } from "@/server/score/ask-score";
import { handToScore } from "@/server/score/hand-to-score";
import { saveScoreTrigger } from "@/server/score/save-score-trigger";
import { shareWorkTrigger } from "@/server/score/share-work-trigger";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { loadTestDb } from "./helpers/test-db";
import { makeVaultUser } from "./helpers/make-vault-user";

const WORK_SECRET = "whsec_MDEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNkZWY=";
const ASK_SECRET = "whsec_" + Buffer.from("abcdefghijklmnopqrstuvwxyz012345").toString("base64");
const WORK_URL = "http://127.0.0.1:8740/hooks/work";
const ASK_URL = "http://127.0.0.1:8740/hooks/ask";

const fetchMock = vi.hoisted(() => vi.fn<typeof fetch>());
vi.mock("@/lib/score/create-pinned-fetch", () => ({
  createPinnedFetch: () => fetchMock,
  PINNED_RESPONSE_LIMIT_BYTES: 64 * 1024,
}));

let db: PrismaClient;
const workspaces: string[] = [];
let workspaceId: string;
let ctx: Awaited<ReturnType<typeof makeVaultUser>>["ctx"];
let readerCtx: Awaited<ReturnType<typeof makeVaultUser>>["ctx"];

beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  db = await loadTestDb();
  const admin = await makeVaultUser("score-shared", [["mcp", "READ"], ["mcp", "UPDATE"], ["deadlines", "READ"]]);
  const reader = await makeVaultUser("score-shared-reader", [["mcp", "READ"]]);
  workspaces.push(admin.workspaceId, reader.workspaceId);
  workspaceId = admin.workspaceId;
  ctx = admin.ctx;
  readerCtx = reader.ctx;
});

afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
  await db.$disconnect();
});

beforeEach(() => {
  fetchMock.mockReset();
});

describe("one Score trigger shared by the work kinds", () => {
  it("saves the same address and secret on two kinds and each row's secret unseals", async () => {
    for (const kind of ["HAND_COMPANY", "INTAKE_ITEM"] as const) {
      await saveScoreTrigger(ctx, { kind, triggerUrl: WORK_URL, secret: WORK_SECRET, enabled: true });
    }
    const rows = await db.scoreTrigger.findMany({ where: { workspaceId, kind: { in: ["HAND_COMPANY", "INTAKE_ITEM"] } } });
    expect(rows).toHaveLength(2);
    expect(rows[0]!.triggerUrl).toBe(rows[1]!.triggerUrl);
    expect(rows[0]!.secretEncrypted).not.toBe(rows[1]!.secretEncrypted);
    for (const row of rows) expect(decryptText(row.secretEncrypted)).toBe(WORK_SECRET);
  });

  it("copies one work row to the other work rows and not to Ask Score", async () => {
    await saveScoreTrigger(ctx, { kind: "ASK_SCORE", triggerUrl: ASK_URL, secret: ASK_SECRET, enabled: true });
    await saveScoreTrigger(ctx, { kind: "PIPELINE_STEP", triggerUrl: WORK_URL, secret: WORK_SECRET, enabled: true });
    const askBefore = await db.scoreTrigger.findFirstOrThrow({ where: { workspaceId, kind: "ASK_SCORE" } });
    const changed = await shareWorkTrigger(ctx, { kind: "PIPELINE_STEP" });
    expect(JSON.stringify(changed)).not.toContain(WORK_SECRET);
    for (const kind of SCORE_WORK_KINDS) {
      const row = await db.scoreTrigger.findFirstOrThrow({ where: { workspaceId, kind } });
      expect(row).toMatchObject({ triggerUrl: WORK_URL, enabled: true });
      expect(decryptText(row.secretEncrypted)).toBe(WORK_SECRET);
    }
    const askAfter = await db.scoreTrigger.findFirstOrThrow({ where: { workspaceId, kind: "ASK_SCORE" } });
    expect(askAfter).toMatchObject({ triggerUrl: ASK_URL, enabled: true, secretEncrypted: askBefore.secretEncrypted });
    expect(decryptText(askAfter.secretEncrypted)).toBe(ASK_SECRET);
  });

  it("audits each changed row without the secret, and leaves matching rows alone", async () => {
    const audits = await db.auditLog.findMany({ where: { workspaceId, action: "SCORE_TRIGGER_SAVED", summary: { startsWith: "Copied" } } });
    // HAND_COMPANY and INTAKE_ITEM already matched from the first test, so only the other three work rows changed.
    expect(audits).toHaveLength(3);
    for (const audit of audits) {
      const text = JSON.stringify(audit);
      expect(text).not.toContain(WORK_SECRET);
      expect(text).not.toContain(WORK_SECRET.slice(6));
      expect(text).not.toContain("v1:");
    }
    const before = await db.auditLog.count({ where: { workspaceId, action: "SCORE_TRIGGER_SAVED", summary: { startsWith: "Copied" } } });
    expect(await shareWorkTrigger(ctx, { kind: "PIPELINE_STEP" })).toEqual([]);
    expect(await db.auditLog.count({ where: { workspaceId, action: "SCORE_TRIGGER_SAVED", summary: { startsWith: "Copied" } } })).toBe(before);
  });

  it("refuses Ask Score as the source, and refuses non-Admins and agents", async () => {
    await expect(shareWorkTrigger(ctx, { kind: "ASK_SCORE" })).rejects.toBeInstanceOf(ValidationError);
    await expect(shareWorkTrigger(readerCtx, { kind: "PIPELINE_STEP" })).rejects.toBeInstanceOf(PermissionError);
    await expect(shareWorkTrigger({ ...ctx, actor: "agent" }, { kind: "PIPELINE_STEP" })).rejects.toBeInstanceOf(PermissionError);
    await expect(shareWorkTrigger(ctx, { kind: "HAND_COMPANY" })).resolves.toEqual([]);
    const reader = await db.scoreTrigger.count({ where: { workspaceId: workspaces[1]! } });
    expect(reader).toBe(0);
  });

  it("refuses a source that is not set up, a source that is switched off, and an unlisted address", async () => {
    const other = await makeVaultUser("score-shared-guards", [["mcp", "READ"], ["mcp", "UPDATE"]]);
    workspaces.push(other.workspaceId);
    await expect(shareWorkTrigger(other.ctx, { kind: "PIPELINE_STEP" })).rejects.toThrow("Set up this trigger");
    // Saved switched off with an address the host rule would refuse: allowed for an off row, so the copy must check it again.
    const lan = "https://10.9.8.7:8741/hooks/work";
    await saveScoreTrigger(other.ctx, { kind: "PIPELINE_STEP", triggerUrl: lan, secret: WORK_SECRET, enabled: false });
    await expect(shareWorkTrigger(other.ctx, { kind: "PIPELINE_STEP" })).rejects.toThrow("Switch this trigger on first");
    await saveScoreTrigger(other.ctx, { kind: "PIPELINE_STEP", triggerUrl: lan, secret: "", enabled: true });
    await expect(shareWorkTrigger(other.ctx, { kind: "PIPELINE_STEP" })).rejects.toBeInstanceOf(ValidationError);
    expect(await db.scoreTrigger.count({ where: { workspaceId: other.workspaceId } })).toBe(1);
  });

  it("sends the kind word in each body, and each call gets its own webhook-id", async () => {
    fetchMock.mockImplementation(async () => new Response('{"ok":true,"jobId":"job_k"}', { status: 200 }));
    await handToScore(ctx, { kind: "OVERDUE_DEADLINES", resource: "deadlines", resourceId: null });
    await askScore(ctx, { question: "Which filings are late for Harbourline Logistics?", pageContext: { path: "/companies" } });
    const sent = fetchMock.mock.calls.map((call) => ({
      body: JSON.parse(String((call[1] as RequestInit).body)) as { kind: string },
      id: ((call[1] as RequestInit).headers as Record<string, string>)["webhook-id"],
    }));
    expect(sent.map((s) => s.body.kind)).toEqual(["overdue_deadlines", "ask"]);
    expect(new Set(sent.map((s) => s.id)).size).toBe(2);
  });
});
