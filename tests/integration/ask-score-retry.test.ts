import "./load-test-env";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { PrismaClient } from "@/generated/prisma/client";
import { askScoreRowNotSent } from "@/lib/score/ask-score-row-not-sent";
import { ScoreCallError } from "@/server/score/score-call-error";
import { askScore } from "@/server/score/ask-score";
import { deliverAskScore } from "@/server/score/deliver-ask-score";
import { listAskScoreHistory } from "@/server/score/list-ask-score-history";
import { listAskScoreTurns } from "@/server/score/list-ask-score-turns";
import { listScoreJobs } from "@/server/score/list-score-jobs";
import { prepareAskScore } from "@/server/score/prepare-ask-score";
import { saveScoreTrigger } from "@/server/score/save-score-trigger";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { loadTestDb } from "./helpers/test-db";
import { makeMembership } from "./helpers/make-membership";
import { makeUser } from "./helpers/make-user";
import { makeVaultUser } from "./helpers/make-vault-user";

const SECRET = "whsec_MDEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNkZWY=";
const GRANTS: [string, "READ" | "UPDATE"][] = [["mcp", "READ"], ["mcp", "UPDATE"], ["companies", "READ"]];
const PAGE = { path: "/companies", title: "Companies" };
const MIN = 60_000;

const fetchMock = vi.hoisted(() => vi.fn<typeof fetch>());
vi.mock("@/lib/score/create-pinned-fetch", () => ({
  createPinnedFetch: () => fetchMock,
  PINNED_RESPONSE_LIMIT_BYTES: 64 * 1024,
}));
let db: PrismaClient;
let workspaceId: string;
let ctx: Awaited<ReturnType<typeof makeVaultUser>>["ctx"];
let counter = 0;

beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  db = await loadTestDb();
  const vault = await makeVaultUser("ask-retry", GRANTS);
  workspaceId = vault.workspaceId;
  ctx = vault.ctx;
  await saveScoreTrigger(ctx, { kind: "ASK_SCORE", triggerUrl: "http://127.0.0.1:8740/hooks/ask", secret: SECRET, enabled: true });
});

afterAll(async () => {
  await deleteTestWorkspace(db, workspaceId);
  await db.$disconnect();
});

beforeEach(() => fetchMock.mockReset());

// Makes a question that Score refused, and returns its row id.
async function failedQuestion(text: string): Promise<string> {
  fetchMock.mockResolvedValueOnce(new Response('{"error":{"code":"unauthorized","message":"bad"}}', { status: 401 }));
  await expect(askScore(ctx, { question: text + " " + ++counter, pageContext: PAGE })).rejects.toBeInstanceOf(ScoreCallError);
  const rows = await db.scoreJobLink.findMany({ where: { workspaceId, kind: "ASK_SCORE", question: { startsWith: text } }, orderBy: { createdAt: "desc" } });
  return rows[0]!.id;
}

async function setMarks(id: string, marks: Record<string, unknown>, ageMs = 0) {
  const row = await db.scoreJobLink.findUniqueOrThrow({ where: { id } });
  await db.scoreJobLink.update({
    where: { id },
    data: { pageContext: { ...(row.pageContext as object), ...marks } as never, createdAt: new Date(Date.now() - ageMs) },
  });
}

describe("Ask Score retry", () => {
  it("keeps the reason a send failed, so the window can show it", async () => {
    const id = await failedQuestion("Why did it fail");
    const turn = (await listAskScoreTurns(ctx)).find((row) => row.id === id)!;
    expect(turn.delivery).toBe("failed");
    expect(turn.failureReason).toBeTruthy();
  });

  it("sends a question asked five minutes ago again as a fresh send, and keeps polling it", async () => {
    const id = await failedQuestion("Old failed question");
    await setMarks(id, {}, 5 * MIN);
    fetchMock.mockResolvedValueOnce(new Response('{"ok":true,"jobId":"job_old"}', { status: 200 }));
    const prepared = await prepareAskScore(ctx, { question: "ignored", retryId: id, pageContext: { path: "/other" } });
    expect(prepared.attempt).toBe("retry");
    const turn = (await listAskScoreTurns(ctx)).find((row) => row.id === id)!;
    expect(turn.delivery).toBe("sending");
    // The send counts from the retry, not from when the question was first asked.
    expect(Date.now() - turn.sendingAt!.getTime()).toBeLessThan(10_000);
    expect(askScoreRowNotSent({ answer: null, pageContext: { delivery: "sending", sendingAt: prepared.pageContext.sendingAt }, createdAt: turn.createdAt }, new Date())).toBe(false);
    await deliverAskScore(ctx, prepared);
    const done = (await listAskScoreTurns(ctx)).find((row) => row.id === id)!;
    expect(done.delivery).toBeNull();
    expect(done.sendingAt).not.toBeNull();
  });

  it("builds the retry from the saved row, not from what the browser posted", async () => {
    const id = await failedQuestion("Original wording");
    const row = await db.scoreJobLink.findUniqueOrThrow({ where: { id } });
    fetchMock.mockResolvedValueOnce(new Response('{"ok":true,"jobId":"job_row"}', { status: 200 }));
    const prepared = await prepareAskScore(ctx, { question: "Forged wording", retryId: id, pageContext: { path: "/forged", companyId: "x" } });
    await deliverAskScore(ctx, prepared);
    const sent = String(fetchMock.mock.calls.at(-1)![1]?.body);
    expect(sent).toContain(row.question);
    expect(sent).not.toContain("Forged wording");
    expect(sent).not.toContain("/forged");
    expect(JSON.parse(sent)).toMatchObject({ recordId: id });
  });

  it("lets only one of two simultaneous Retry clicks through", async () => {
    const id = await failedQuestion("Double click");
    const attempts = await Promise.allSettled([
      prepareAskScore(ctx, { question: "x", retryId: id, pageContext: PAGE }),
      prepareAskScore(ctx, { question: "x", retryId: id, pageContext: PAGE }),
    ]);
    expect(attempts.filter((a) => a.status === "fulfilled")).toHaveLength(1);
    expect(attempts.filter((a) => a.status === "rejected")).toHaveLength(1);
  });

  it("refuses a retry of a question that is still being sent, or already answered", async () => {
    const sending = await failedQuestion("Still going");
    await setMarks(sending, { delivery: "sending", sendingAt: new Date().toISOString() });
    await expect(prepareAskScore(ctx, { question: "x", retryId: sending, pageContext: PAGE })).rejects.toThrow(/already being sent/);
    const answered = await failedQuestion("Answered anyway");
    await db.scoreJobLink.update({ where: { id: answered }, data: { answer: "Done.", answeredAt: new Date() } });
    await expect(prepareAskScore(ctx, { question: "x", retryId: answered, pageContext: PAGE })).rejects.toThrow(/already/);
  });

  it("takes up a question left 'sending' by a restart, once a minute has passed", async () => {
    const id = await failedQuestion("Left sending");
    await setMarks(id, { delivery: "sending", sendingAt: new Date(Date.now() - 2 * MIN).toISOString() });
    const prepared = await prepareAskScore(ctx, { question: "x", retryId: id, pageContext: PAGE });
    expect(prepared.questionId).toBe(id);
  });

  it("never touches another person's failed question, whatever id the browser posts", async () => {
    const id = await failedQuestion("Private failure");
    const other = await makeUser({ name: "Marcus Lim" });
    const role = await db.membership.findFirstOrThrow({ where: { workspaceId } });
    await makeMembership(other.id, workspaceId, role.roleId);
    const otherCtx = { ...ctx, userId: other.id, actorName: other.name };
    fetchMock.mockResolvedValueOnce(new Response('{"ok":true,"jobId":"job_o"}', { status: 200 }));
    const prepared = await prepareAskScore(otherCtx, { question: "Marcus asks", retryId: id, pageContext: PAGE });
    expect(prepared.questionId).not.toBe(id);
    expect(prepared.attempt).toBe("first");
    const row = await db.scoreJobLink.findUniqueOrThrow({ where: { id } });
    expect(row.createdById).toBe(ctx.userId);
    expect((await listAskScoreTurns(otherCtx)).map((turn) => turn.id)).not.toContain(id);
  });
});

describe("Ask Score delivery record", () => {
  it("audits a send with its job id, and a failed one with its reason code, a retry too", async () => {
    const failedId = await failedQuestion("Audited failure");
    const failedAudit = await db.auditLog.findMany({ where: { workspaceId, resourceId: failedId, action: "ASK_SCORE_SEND_FAILED" } });
    expect(failedAudit).toHaveLength(1);
    expect(failedAudit[0]!.after).toMatchObject({ attempt: "first", code: "unauthorized" });
    expect(JSON.stringify(failedAudit[0]!.after)).not.toContain("Audited failure");
    fetchMock.mockResolvedValueOnce(new Response('{"ok":true,"jobId":"job_a"}', { status: 200 }));
    await deliverAskScore(ctx, await prepareAskScore(ctx, { question: "x", retryId: failedId, pageContext: PAGE }));
    const sent = await db.auditLog.findMany({ where: { workspaceId, resourceId: failedId, action: "ASK_SCORE_SENT" } });
    expect(sent).toHaveLength(1);
    expect(sent[0]!.after).toMatchObject({ attempt: "retry", jobId: "job_a" });
    expect(await db.auditLog.count({ where: { workspaceId, action: "ASKED_SCORE", after: { path: ["jobLinkId"], equals: failedId } } })).toBe(1);
  });

  it("shows a question a restart left 'sending' as not sent in Earlier questions and the Home strip", async () => {
    const id = await failedQuestion("Restart victim");
    await setMarks(id, { delivery: "sending", sendingAt: new Date(Date.now() - 5 * MIN).toISOString() }, 5 * MIN);
    const history = await listAskScoreHistory(ctx, { q: "", page: 1 });
    expect(history.rows.find((row) => row.id === id)?.notSent).toBe(true);
    expect((await listScoreJobs(ctx, { resource: "ask" })).map((job) => job.id)).not.toContain(id);
  });
});
