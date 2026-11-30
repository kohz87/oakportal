import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PrismaClient } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { NotFoundError, PermissionError, ValidationError } from "@/lib/errors";
import { listAskScoreTurns } from "@/server/score/list-ask-score-turns";
import { postScoreReplyTool } from "@/server/mcp/tools/post-score-reply";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { loadTestDb } from "./helpers/test-db";
import { makeMembership } from "./helpers/make-membership";
import { makeUser } from "./helpers/make-user";
import { makeVaultUser } from "./helpers/make-vault-user";

let db: PrismaClient;
let workspaceId: string;
let otherWorkspaceId: string;
let person: Ctx;
let agent: Ctx;
let otherAgent: Ctx;
let noMcpAgent: Ctx;
let noMcpWorkspaceId: string;
let userId: string;
let otherUserId: string;

async function makeQuestion(ws: string, by: string, kind: "ASK_SCORE" | "HAND_COMPANY" = "ASK_SCORE") {
  return db.scoreJobLink.create({
    data: { workspaceId: ws, kind, resource: kind === "ASK_SCORE" ? "ask" : "companies", status: "SENT", createdById: by, question: "Which filings are due?" },
  });
}

function reply(ctx: Ctx, questionId: string, answer: string) {
  return postScoreReplyTool.run(ctx, { questionId, answer }) as Promise<{ answered: boolean; replaced: boolean }>;
}

beforeAll(async () => {
  db = await loadTestDb();
  const mine = await makeVaultUser("ask-answers", [["mcp", "READ"]]);
  const theirs = await makeVaultUser("ask-answers-other", [["mcp", "READ"]]);
  const noMcp = await makeVaultUser("ask-answers-nomcp", [["tasks", "READ"]]);
  workspaceId = mine.workspaceId;
  otherWorkspaceId = theirs.workspaceId;
  userId = mine.userId;
  otherUserId = theirs.userId;
  person = mine.ctx;
  agent = { ...mine.ctx, actor: "agent", channel: "mcp", actorName: "Score connection (agent)" };
  otherAgent = { ...theirs.ctx, actor: "agent", channel: "mcp", actorName: "Score connection (agent)" };
  noMcpAgent = { ...noMcp.ctx, actor: "agent", channel: "mcp", actorName: "Score connection (agent)" };
  noMcpWorkspaceId = noMcp.workspaceId;
});

afterAll(async () => {
  await deleteTestWorkspace(db, workspaceId);
  await deleteTestWorkspace(db, otherWorkspaceId);
  await deleteTestWorkspace(db, noMcpWorkspaceId);
  await db.$disconnect();
});

describe("post_score_reply", () => {
  it("stores the answer, then replaces it on a later call and audits both without the answer text", async () => {
    const question = await makeQuestion(workspaceId, userId);
    expect(await reply(agent, question.id, "Two filings are due on Friday.")).toMatchObject({ answered: true, replaced: false });
    const first = await db.scoreJobLink.findUniqueOrThrow({ where: { id: question.id } });
    expect(first).toMatchObject({ answer: "Two filings are due on Friday.", answeredBy: "Score connection (agent)" });
    expect(first.answeredAt).toBeInstanceOf(Date);

    expect(await reply(agent, question.id, "Correction: three filings.")).toMatchObject({ replaced: true });
    expect((await db.scoreJobLink.findUniqueOrThrow({ where: { id: question.id } })).answer).toBe("Correction: three filings.");

    const rows = await db.auditLog.findMany({ where: { workspaceId, action: "ASK_SCORE_ANSWERED", resourceId: question.id }, orderBy: { at: "asc" } });
    expect(rows.map((row) => row.summary)).toEqual(["Score answered a question", "Score replaced its answer to a question"]);
    expect(rows[0]!.channel).toBe("MCP");
    expect(JSON.stringify(rows)).not.toMatch(/filings/);
  });

  it("refuses another workspace's question and a link that is not an Ask Score question", async () => {
    const foreign = await makeQuestion(otherWorkspaceId, otherUserId);
    await expect(reply(agent, foreign.id, "Hello")).rejects.toThrow(new NotFoundError("No such Ask Score question."));
    const handed = await makeQuestion(workspaceId, userId, "HAND_COMPANY");
    await expect(reply(agent, handed.id, "Hello")).rejects.toBeInstanceOf(NotFoundError);
    await expect(reply(agent, "no-such-id", "Hello")).rejects.toBeInstanceOf(NotFoundError);
    expect((await db.scoreJobLink.findUniqueOrThrow({ where: { id: foreign.id } })).answer).toBeNull();
    // The same check holds from the other workspace's side.
    const mine = await makeQuestion(workspaceId, userId);
    await expect(reply(otherAgent, mine.id, "Hello")).rejects.toBeInstanceOf(NotFoundError);
  });

  it("refuses a token whose creator may not read MCP settings, and stores nothing", async () => {
    const question = await makeQuestion(noMcpWorkspaceId, noMcpAgent.userId!);
    await expect(reply(noMcpAgent, question.id, "Two filings.")).rejects.toBeInstanceOf(PermissionError);
    expect((await db.scoreJobLink.findUniqueOrThrow({ where: { id: question.id } })).answer).toBeNull();
  });

  it("refuses an answer that carries an ID number or a secret", async () => {
    const question = await makeQuestion(workspaceId, userId);
    await expect(reply(agent, question.id, "Her number is S1234567D.")).rejects.toThrow(ValidationError);
    await expect(reply(agent, question.id, "whsec_abc")).rejects.toThrow(/answer/);
    expect((await db.scoreJobLink.findUniqueOrThrow({ where: { id: question.id } })).answer).toBeNull();
  });
});

describe("listAskScoreTurns", () => {
  it("returns the asker's own questions with their answers, oldest first, and no one else's", async () => {
    const asker = await makeUser({ name: "Aisha Rahman" });
    const role = await db.membership.findFirstOrThrow({ where: { userId }, select: { roleId: true } });
    await makeMembership(asker.id, workspaceId, role.roleId);
    const mine = await makeQuestion(workspaceId, asker.id);
    await new Promise((resolve) => setTimeout(resolve, 5));
    const later = await makeQuestion(workspaceId, asker.id);
    await reply(agent, later.id, "Done.");
    const askerCtx: Ctx = { ...person, userId: asker.id };
    const turns = await listAskScoreTurns(askerCtx);
    expect(turns.map((turn) => turn.id)).toEqual([mine.id, later.id]);
    expect(turns[1]).toMatchObject({ answer: "Done." });
    expect(turns[0]!.answer).toBeNull();
    expect((await listAskScoreTurns(person)).map((turn) => turn.id)).not.toContain(mine.id);
  });

  it("refuses an agent, even one acting for the asker", async () => {
    await expect(listAskScoreTurns(agent)).rejects.toBeInstanceOf(PermissionError);
  });

  it("leaves out an Ask Score row that has no question text", async () => {
    const blank = await db.scoreJobLink.create({
      data: { workspaceId, kind: "ASK_SCORE", resource: "ask", status: "SENT", createdById: userId, question: null },
    });
    expect((await listAskScoreTurns(person)).map((turn) => turn.id)).not.toContain(blank.id);
  });
});
