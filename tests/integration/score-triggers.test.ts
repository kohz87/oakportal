import "./load-test-env";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createHmac } from "node:crypto";
import type { PrismaClient } from "@/generated/prisma/client";
import { decryptText } from "@/lib/crypto/decrypt-text";
import { ConflictError, PermissionError, ValidationError } from "@/lib/errors";
import { ScoreCallError } from "@/server/score/score-call-error";
import { askScore } from "@/server/score/ask-score";
import { listAskScoreTurns } from "@/server/score/list-ask-score-turns";
import { prepareAskScore } from "@/server/score/prepare-ask-score";
import { handToScore } from "@/server/score/hand-to-score";
import { listScoreJobs } from "@/server/score/list-score-jobs";
import { listScoreTriggers } from "@/server/score/list-score-triggers";
import { saveScoreTrigger } from "@/server/score/save-score-trigger";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { loadTestDb } from "./helpers/test-db";
import { makeVaultUser } from "./helpers/make-vault-user";

const SECRET = "whsec_MDEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNkZWY=";
const KEY = Buffer.from("0123456789abcdef0123456789abcdef");
const TRIGGER_BASE = "http://127.0.0.1:8740/hooks/";
const GRANTS: [string, "READ" | "UPDATE"][] = [
  ["mcp", "READ"],
  ["mcp", "UPDATE"],
  ["companies", "READ"],
  ["deadlines", "READ"],
];

// Checks a signature the way a receiver does, with the same algorithm, computed here independently.
function signatureOk(headers: Record<string, string>, body: string): boolean {
  const expected = "v1," + createHmac("sha256", KEY)
    .update(headers["webhook-id"] + "." + headers["webhook-timestamp"] + "." + body)
    .digest("base64");
  return headers["webhook-signature"] === expected;
}

function sentHeaders(call: unknown[]): Record<string, string> {
  const init = call[1] as RequestInit;
  return init.headers as Record<string, string>;
}

// sendTrigger connects through createPinnedFetch(vetted address); the tests swap it for a mock.
const fetchMock = vi.hoisted(() => vi.fn<typeof fetch>());
vi.mock("@/lib/score/create-pinned-fetch", () => ({
  createPinnedFetch: () => fetchMock,
  PINNED_RESPONSE_LIMIT_BYTES: 64 * 1024,
}));
let db: PrismaClient;
let workspaceId: string;
let ctx: Awaited<ReturnType<typeof makeVaultUser>>["ctx"];
let companyId: string;

beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  db = await loadTestDb();
  const vault = await makeVaultUser("score-triggers", GRANTS);
  workspaceId = vault.workspaceId;
  ctx = vault.ctx;
  companyId = vault.company.id;
});

afterAll(async () => {
  await deleteTestWorkspace(db, workspaceId);
  await db.$disconnect();
});

beforeEach(() => {
  fetchMock.mockReset();
});

describe("Score triggers", () => {
  it("saves a trigger, seals the secret and never returns it", async () => {
    const saved = await saveScoreTrigger(ctx, {
      kind: "OVERDUE_DEADLINES",
      triggerUrl: TRIGGER_BASE + "overdue",
      secret: SECRET,
      enabled: true,
    });
    expect(JSON.stringify(saved)).not.toContain(SECRET);
    const row = await db.scoreTrigger.findFirst({ where: { workspaceId, kind: "OVERDUE_DEADLINES" } });
    expect(row?.secretEncrypted).not.toContain(SECRET);
    expect(decryptText(row!.secretEncrypted)).toBe(SECRET);
    const listed = await listScoreTriggers(ctx);
    expect(JSON.stringify(listed)).not.toContain(SECRET);
    expect(listed.find((t) => t.kind === "OVERDUE_DEADLINES")).toMatchObject({ configured: true, enabled: true });
  });

  it("refuses a changed address until the secret is entered again", async () => {
    await expect(
      saveScoreTrigger(ctx, { kind: "OVERDUE_DEADLINES", triggerUrl: TRIGGER_BASE + "moved", secret: "", enabled: true }),
    ).rejects.toBeInstanceOf(ConflictError);
  });

  it("refuses a bad secret and a plain http address that is not this machine", async () => {
    await expect(
      saveScoreTrigger(ctx, { kind: "INTAKE_ITEM", triggerUrl: TRIGGER_BASE + "x", secret: "nope", enabled: true }),
    ).rejects.toBeInstanceOf(ValidationError);
    await expect(
      saveScoreTrigger(ctx, { kind: "INTAKE_ITEM", triggerUrl: "http://example.com/hooks/x", secret: SECRET, enabled: true }),
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it("saves a LAN https address only when its origin is listed in SCORE_TRIGGER_ORIGINS", async () => {
    const input = { kind: "INTAKE_ITEM" as const, triggerUrl: "https://10.9.8.7:8741/hooks/lan", secret: SECRET, enabled: true };
    await expect(saveScoreTrigger(ctx, input)).rejects.toThrow(ValidationError);
    vi.stubEnv("SCORE_TRIGGER_ORIGINS", "https://10.9.8.7:8741");
    try {
      expect((await saveScoreTrigger(ctx, input)).triggerUrl).toBe(input.triggerUrl);
      await expect(saveScoreTrigger(ctx, { ...input, triggerUrl: "https://169.254.169.254:8741/hooks/x" })).rejects.toThrow(ValidationError);
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it("skips the host check for an unchanged address or when switching off, but not for a new one", async () => {
    const input = { kind: "INTAKE_ITEM" as const, triggerUrl: "https://10.9.8.7:8741/hooks/lan", secret: SECRET, enabled: true };
    vi.stubEnv("SCORE_TRIGGER_ORIGINS", "https://10.9.8.7:8741");
    try {
      await saveScoreTrigger(ctx, input);
    } finally {
      vi.unstubAllEnvs(); // the origin is now unlisted, as if the setting was later changed
    }
    const off = { ...input, secret: "", enabled: false };
    expect((await saveScoreTrigger(ctx, off)).enabled).toBe(false);
    expect((await saveScoreTrigger(ctx, { ...input, secret: "" })).enabled).toBe(true); // unchanged address: no host check
    await expect(saveScoreTrigger(ctx, { ...input, triggerUrl: "https://10.9.8.9:8741/hooks/new" })).rejects.toThrow(ValidationError);
  });

  it("hands the overdue list to Score with a signed call, and records the job and the audit row", async () => {
    fetchMock.mockResolvedValueOnce(new Response('{"ok":true,"jobId":"job_9"}', { status: 200 }));
    const result = await handToScore(ctx, { kind: "OVERDUE_DEADLINES", resource: "deadlines", resourceId: null });
    expect(result).toEqual({ status: "SENT", jobId: "job_9", queueId: null });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe(TRIGGER_BASE + "overdue");
    expect(init?.method).toBe("POST");
    const body = String(init?.body);
    expect(signatureOk(sentHeaders(fetchMock.mock.calls[0]!), body)).toBe(true);
    expect(body).not.toContain(SECRET);
    expect(JSON.parse(body).ref).toBe("Overdue deadlines");

    const link = await db.scoreJobLink.findFirst({ where: { workspaceId, kind: "OVERDUE_DEADLINES" } });
    expect(link).toMatchObject({ jobId: "job_9", status: "SENT", resource: "deadlines" });
    const audit = await db.auditLog.findFirst({ where: { workspaceId, action: "HANDED_TO_SCORE" } });
    expect(audit?.channel).toBe("SCORE");
    const trigger = await db.scoreTrigger.findFirst({ where: { workspaceId, kind: "OVERDUE_DEADLINES" } });
    expect(trigger?.lastStatus).toBe("started");
  });

  it("hands a company to Score through its own trigger", async () => {
    await saveScoreTrigger(ctx, { kind: "HAND_COMPANY", triggerUrl: TRIGGER_BASE + "company", secret: SECRET, enabled: true });
    fetchMock.mockResolvedValueOnce(new Response('{"ok":true,"jobId":"job_c"}', { status: 200 }));
    const result = await handToScore(ctx, { kind: "HAND_COMPANY", resource: "companies", resourceId: companyId });
    expect(result.jobId).toBe("job_c");
    const body = JSON.parse(String(fetchMock.mock.calls[0]![1]?.body)) as { ref: string; title: string };
    expect(body.ref).toBe("Kopi Lane Holdings Pte. Ltd.");
    expect((body as { recordId?: string }).recordId).toBe(companyId);
  });

  it("asks a question, queues it when Score is busy, and shows the author the job", async () => {
    await saveScoreTrigger(ctx, { kind: "ASK_SCORE", triggerUrl: TRIGGER_BASE + "ask", secret: SECRET, enabled: true });
    fetchMock.mockResolvedValueOnce(new Response('{"ok":true,"queued":true,"queueId":"q_1"}', { status: 202 }));
    const result = await askScore(ctx, {
      question: "Which deadlines slipped this month?",
      pageContext: { path: "/companies", title: "Companies", companyId },
    });
    expect(result).toEqual({ status: "QUEUED", queueId: "q_1", jobId: null });
    const link = await db.scoreJobLink.findFirst({ where: { workspaceId, kind: "ASK_SCORE" } });
    expect(link).toMatchObject({ status: "QUEUED", queueId: "q_1", question: "Which deadlines slipped this month?" });
    const jobs = await listScoreJobs(ctx, { resource: "ask" });
    expect(jobs.map((job) => job.queueId)).toContain("q_1");
    // The body carries the question's own row id as recordId, so Score can post the answer back to it.
    const sent = JSON.parse(String(fetchMock.mock.calls[0]![1]?.body)) as { recordId?: string };
    expect(sent.recordId).toBe(link!.id);
    expect(sent.recordId).not.toBe(companyId);
  });

  it("keeps one row, whose id is the recordId Score received both times, when a send is retried within the minute", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-11-30T03:15:10Z"));
    try {
      const input = { question: "Which filings are late for Harbourline Logistics?", pageContext: { path: "/companies", title: "Companies" } };
      // The first send times out on our side although Score may have taken it: the question is kept, marked as not sent.
      fetchMock.mockRejectedValueOnce(new Error("timeout"));
      await expect(askScore(ctx, input)).rejects.toBeInstanceOf(ScoreCallError);
      expect((await listAskScoreTurns(ctx)).find((turn) => turn.question === input.question)?.delivery).toBe("failed");
      vi.setSystemTime(new Date("2026-11-30T03:15:40Z"));
      fetchMock.mockResolvedValue(new Response('{"ok":true,"jobId":"job_r"}', { status: 200 }));
      await askScore(ctx, input);
      // A second tab sending the same question: Score answers with the repeat, and no second row appears.
      fetchMock.mockResolvedValue(new Response('{"ok":true,"jobId":"job_r"}', { status: 200 }));
      await askScore(ctx, input);
      const ids = fetchMock.mock.calls.map((call) => (JSON.parse(String((call[1] as RequestInit).body)) as { recordId: string }).recordId);
      expect(new Set(ids).size).toBe(1);
      const rows = await db.scoreJobLink.findMany({ where: { workspaceId, kind: "ASK_SCORE", question: input.question } });
      expect(rows.map((row) => row.id)).toEqual([ids[0]]);
      expect((await listAskScoreTurns(ctx)).find((turn) => turn.question === input.question)?.delivery).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it("keeps the question, marked as not sent, when Score refuses the ask", async () => {
    fetchMock.mockResolvedValueOnce(new Response('{"error":{"code":"unauthorized","message":"bad"}}', { status: 401 }));
    await expect(askScore(ctx, { question: "Will this fail?", pageContext: { path: "/companies" } })).rejects.toBeInstanceOf(ScoreCallError);
    const turn = (await listAskScoreTurns(ctx)).find((row) => row.question === "Will this fail?");
    expect(turn).toMatchObject({ delivery: "failed", answer: null });
  });

  it("saves the question as sending before it calls Score", async () => {
    let seen: string | null = null;
    fetchMock.mockImplementationOnce(async () => {
      seen = (await listAskScoreTurns(ctx)).find((row) => row.question === "Saved first?")?.delivery ?? null;
      return new Response('{"ok":true,"jobId":"job_s"}', { status: 200 });
    });
    await askScore(ctx, { question: "Saved first?", pageContext: { path: "/companies" } });
    expect(seen).toBe("sending");
    const turn = (await listAskScoreTurns(ctx)).find((row) => row.question === "Saved first?");
    expect(turn).toMatchObject({ delivery: null, status: "SENT" });
  });

  it("saves the question and returns before Score answers, so a hung call cannot hold up the window", async () => {
    // Score never answers; prepareAskScore returns at once, with the row already saved.
    fetchMock.mockImplementation(() => new Promise<Response>(() => undefined));
    const prepared = await prepareAskScore(ctx, { question: "Never answered?", pageContext: { path: "/companies" } });
    const turn = (await listAskScoreTurns(ctx)).find((row) => row.id === prepared.questionId);
    expect(turn).toMatchObject({ delivery: "sending", question: "Never answered?" });
    fetchMock.mockReset();
  });

  it("sends a failed question again on Retry using the same row, and the same recordId", async () => {
    const input = { question: "Retry me please", pageContext: { path: "/companies" } };
    fetchMock.mockRejectedValueOnce(new Error("down"));
    await expect(askScore(ctx, input)).rejects.toBeInstanceOf(ScoreCallError);
    const failed = (await listAskScoreTurns(ctx)).find((row) => row.question === input.question)!;
    expect(failed.delivery).toBe("failed");
    fetchMock.mockResolvedValueOnce(new Response('{"ok":true,"jobId":"job_t"}', { status: 200 }));
    await askScore(ctx, { ...input, retryId: failed.id });
    const sent = JSON.parse(String(fetchMock.mock.calls.at(-1)![1]?.body)) as { recordId: string };
    expect(sent.recordId).toBe(failed.id);
    const rows = (await listAskScoreTurns(ctx)).filter((row) => row.question === input.question);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ id: failed.id, delivery: null });
  });

  it("ignores a retry id that is not the person's own question", async () => {
    fetchMock.mockResolvedValueOnce(new Response('{"ok":true,"jobId":"job_u"}', { status: 200 }));
    await askScore(ctx, { question: "Someone else's id", retryId: "ask_doesnotexist", pageContext: { path: "/companies" } });
    const sent = JSON.parse(String(fetchMock.mock.calls.at(-1)![1]?.body)) as { recordId: string };
    expect(sent.recordId).not.toBe("ask_doesnotexist");
  });

  it("shows a refusal from Score with its message and records it on the trigger", async () => {
    fetchMock.mockResolvedValueOnce(new Response('{"error":{"code":"unauthorized","message":"bad"}}', { status: 401 }));
    const failure = handToScore(ctx, { kind: "HAND_COMPANY", resource: "companies", resourceId: companyId });
    await expect(failure).rejects.toBeInstanceOf(ScoreCallError);
    await expect(failure).rejects.toMatchObject({ failureCode: "unauthorized" });
    const trigger = await db.scoreTrigger.findFirst({ where: { workspaceId, kind: "HAND_COMPANY" } });
    expect(trigger?.lastStatus).toBe("unauthorized");
  });

  it("gives a double click the same webhook-id, and records only a known failure code", async () => {
    fetchMock.mockImplementation(async () => new Response('{"ok":true,"jobId":"job_d"}', { status: 200 }));
    await handToScore(ctx, { kind: "OVERDUE_DEADLINES", resource: "deadlines", resourceId: null });
    await handToScore(ctx, { kind: "OVERDUE_DEADLINES", resource: "deadlines", resourceId: null });
    const ids = fetchMock.mock.calls.map((call) => sentHeaders(call as unknown[])["webhook-id"]);
    expect(ids).toHaveLength(2);
    expect(ids[0]).toBe(ids[1]);
    expect(ids[0]).toMatch(/^msg_[0-9a-f]{32}$/);
    fetchMock.mockReset();
    fetchMock.mockResolvedValueOnce(new Response('{"error":{"code":"<script>alert(1)</script>","message":"x"}}', { status: 500 }));
    await expect(handToScore(ctx, { kind: "HAND_COMPANY", resource: "companies", resourceId: companyId })).rejects.toMatchObject({
      failureCode: "unexpected",
    });
    const trigger = await db.scoreTrigger.findFirst({ where: { workspaceId, kind: "HAND_COMPANY" } });
    expect(trigger?.lastStatus).toBe("unexpected");
  });

  it("lists Score jobs with no resource only for records the person may read", async () => {
    await db.scoreJobLink.create({
      data: { workspaceId, kind: "INTAKE_ITEM", resource: "intake", resourceId: "p_none", status: "SENT", jobId: "job_intake", createdById: ctx.userId! },
    });
    const jobs = await listScoreJobs(ctx);
    expect(jobs.map((job) => job.jobId)).not.toContain("job_intake");
    expect(jobs.map((job) => job.jobId)).toContain("job_d");
  });

  it("gives a record's strip more jobs than it shows, so an older open one is not cut before Score is asked", async () => {
    const resourceId = "c_many_jobs";
    await db.scoreJobLink.createMany({
      data: Array.from({ length: 14 }, (_, index) => ({ workspaceId, kind: "HAND_COMPANY" as const, resource: "companies", resourceId, status: "SENT" as const, jobId: "job_many_" + index, createdById: ctx.userId! })),
    });
    expect(await listScoreJobs(ctx, { resource: "companies", resourceId })).toHaveLength(14);
    await db.scoreJobLink.deleteMany({ where: { workspaceId, resourceId } });
  });

  it("leaves your answered and cleared questions out of the Home strip (openOnly) but keeps open ones and work", async () => {
    const mine = (question: string, extra: object) =>
      db.scoreJobLink.create({
        data: { workspaceId, kind: "ASK_SCORE", resource: "ask", status: "SENT", question, createdById: ctx.userId!, ...extra },
      });
    await mine("Home strip open question", {});
    await mine("Home strip answered question", { answer: "Done.", answeredAt: new Date() });
    await mine("Home strip cleared question", { hiddenAt: new Date() });
    const all = (await listScoreJobs(ctx)).map((job) => job.question);
    expect(all).toEqual(expect.arrayContaining(["Home strip open question", "Home strip answered question"]));
    const open = await listScoreJobs(ctx, { openOnly: true });
    const questions = open.map((job) => job.question);
    expect(questions).toContain("Home strip open question");
    expect(questions).not.toContain("Home strip answered question");
    expect(questions).not.toContain("Home strip cleared question");
    expect(open.map((job) => job.jobId)).toContain("job_d");
  });

  it("refuses agents and a trigger that is switched off, without calling Score", async () => {
    await expect(
      handToScore({ ...ctx, actor: "agent" }, { kind: "OVERDUE_DEADLINES", resource: "deadlines", resourceId: null }),
    ).rejects.toBeInstanceOf(PermissionError);
    await expect(askScore({ ...ctx, actor: "agent" }, { question: "Hi", pageContext: { path: "/" } })).rejects.toBeInstanceOf(
      PermissionError,
    );
    await saveScoreTrigger(ctx, { kind: "DECLINED_ENVELOPE", triggerUrl: TRIGGER_BASE + "declined", secret: SECRET, enabled: false });
    await expect(
      handToScore(ctx, { kind: "DECLINED_ENVELOPE", resource: "esigning", resourceId: "env_none" }),
    ).rejects.toBeInstanceOf(ValidationError);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
