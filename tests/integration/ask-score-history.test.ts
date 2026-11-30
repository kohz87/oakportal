import "./load-test-env";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { PermissionError } from "@/lib/errors";
import { clearAskScore } from "@/server/score/clear-ask-score";
import { listAskScoreHistory } from "@/server/score/list-ask-score-history";
import { listAskScoreTurns } from "@/server/score/list-ask-score-turns";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

// Ask Score history: Clear hides only the person's own questions from the window, the Earlier questions list still holds
// them (search, paging), and the two download routes hold only the signed-in person's own rows.
const mocks = vi.hoisted(() => ({ requireCtx: vi.fn() }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: mocks.requireCtx }));

import { GET as csvExport } from "@/app/(staff)/score/questions/export/csv/route";
import { GET as markdownExport } from "@/app/(staff)/score/questions/export/markdown/route";

const workspaces: string[] = [];
let mei: Ctx;
let wei: Ctx;
let otherWorkspaceUser: Ctx;
let workspaceId: string;
const base = new Date("2026-11-01T02:00:00Z").getTime();
const BOM = String.fromCharCode(0xfeff);

async function ask(ctx: Ctx, question: string, minutes: number, extra: { answer?: string; hiddenAt?: Date; kind?: "ASK_SCORE" | "HAND_COMPANY" } = {}) {
  return db.scoreJobLink.create({
    data: {
      workspaceId: ctx.workspaceId,
      kind: extra.kind ?? "ASK_SCORE",
      resource: "ask",
      status: "SENT",
      createdById: ctx.userId!,
      question,
      createdAt: new Date(base + minutes * 60_000),
      answer: extra.answer ?? null,
      answeredAt: extra.answer ? new Date(base + minutes * 60_000 + 30_000) : null,
      hiddenAt: extra.hiddenAt ?? null,
    },
  });
}

async function userIn(wsId: string, name: string): Promise<Ctx> {
  const role = await makeRole(wsId, []);
  const user = await makeUser({ name });
  await makeMembership(user.id, wsId, role.id);
  return personCtx(user.id, wsId, role.id);
}

beforeAll(async () => {
  const ws = await makeWorkspace("ask-history");
  const other = await makeWorkspace("ask-history-other");
  workspaces.push(ws.id, other.id);
  workspaceId = ws.id;
  mei = await userIn(ws.id, "Mei Ling Tan");
  wei = await userIn(ws.id, "Wei Ting Ong");
  otherWorkspaceUser = await userIn(other.id, "Siti Rahman");
});

afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

beforeEach(async () => {
  await db.scoreJobLink.deleteMany({ where: { workspaceId: { in: workspaces } } });
  mocks.requireCtx.mockReset();
});

describe("the window", () => {
  it("shows the last 20 questions that are not hidden, oldest first, and never another person's", async () => {
    for (let i = 0; i < 22; i++) await ask(mei, "Question " + i, i);
    await ask(mei, "Hidden question", 30, { hiddenAt: new Date() });
    await ask(wei, "Wei's question", 31);
    await ask(mei, "Handed company", 32, { kind: "HAND_COMPANY" });
    const turns = await listAskScoreTurns(mei);
    expect(turns).toHaveLength(20);
    expect(turns[0]!.question).toBe("Question 2");
    expect(turns[19]!.question).toBe("Question 21");
  });
});

describe("Clear", () => {
  it("hides only the caller's own Ask Score rows, keeps them, and audits the count without text", async () => {
    await ask(mei, "Which filings are due?", 1, { answer: "Two filings." });
    await ask(mei, "Is the AGM booked?", 2);
    const theirs = await ask(wei, "Wei private question", 3);
    const handed = await ask(mei, "Handed company", 4, { kind: "HAND_COMPANY" });
    const foreign = await ask(otherWorkspaceUser, "Other workspace question", 5);

    expect(await clearAskScore(mei)).toEqual({ cleared: 2 });
    expect(await listAskScoreTurns(mei)).toEqual([]);
    expect((await listAskScoreTurns(wei)).map((turn) => turn.question)).toEqual(["Wei private question"]);
    for (const row of [theirs, handed, foreign]) {
      expect((await db.scoreJobLink.findUniqueOrThrow({ where: { id: row.id } })).hiddenAt).toBeNull();
    }
    expect(await db.scoreJobLink.count({ where: { workspaceId, createdById: mei.userId!, hiddenAt: { not: null } } })).toBe(2);

    const audit = await db.auditLog.findMany({ where: { workspaceId, action: "ASK_SCORE_CLEARED" } });
    expect(audit).toHaveLength(1);
    expect(audit[0]!.after).toEqual({ count: 2 });
    expect(JSON.stringify(audit)).not.toMatch(/filings|AGM/);
    // Nothing left to clear: no second audit row.
    expect(await clearAskScore(mei)).toEqual({ cleared: 0 });
    expect(await db.auditLog.count({ where: { workspaceId, action: "ASK_SCORE_CLEARED" } })).toBe(1);
  });

  it("refuses a caller that is not a signed-in person", async () => {
    await expect(clearAskScore({ ...mei, actor: "agent", userId: null })).rejects.toBeInstanceOf(PermissionError);
  });
});

describe("Earlier questions", () => {
  it("lists hidden questions too, newest first, only the caller's own", async () => {
    await ask(mei, "Old and cleared", 1, { hiddenAt: new Date() });
    await ask(mei, "Newest", 2);
    await ask(wei, "Wei's question", 3);
    await ask(otherWorkspaceUser, "Other workspace question", 4);
    const history = await listAskScoreHistory(mei, { q: "", page: 1 });
    expect(history.rows.map((row) => row.question)).toEqual(["Newest", "Old and cleared"]);
    expect(history.total).toBe(2);
  });

  it("searches the question and the answer text, ignoring case, and never reaches another person's rows", async () => {
    await ask(mei, "Which ACRA filings are due?", 1, { answer: "Kopi Lane files on Friday." });
    await ask(mei, "Is the AGM booked?", 2, { answer: "Yes, 14 December." });
    await ask(wei, "Kopi question from Wei", 3, { answer: "Kopi answer" });
    expect((await listAskScoreHistory(mei, { q: "acra", page: 1 })).rows.map((row) => row.question)).toEqual(["Which ACRA filings are due?"]);
    expect((await listAskScoreHistory(mei, { q: "KOPI", page: 1 })).rows.map((row) => row.question)).toEqual(["Which ACRA filings are due?"]);
    expect((await listAskScoreHistory(mei, { q: "december", page: 1 })).total).toBe(1);
    expect((await listAskScoreHistory(mei, { q: "nothing like this", page: 1 })).rows).toEqual([]);
  });

  it("treats _ and % in the search as the characters themselves, not wildcards", async () => {
    await ask(mei, "Rate is 50% of fees", 1, { answer: "Yes" });
    await ask(mei, "Rate is 500 of fees", 2);
    await ask(mei, "Check client_id field", 3);
    await ask(mei, "Check clientXid field", 4);
    expect((await listAskScoreHistory(mei, { q: "50%", page: 1 })).rows.map((row) => row.question)).toEqual(["Rate is 50% of fees"]);
    expect((await listAskScoreHistory(mei, { q: "client_id", page: 1 })).rows.map((row) => row.question)).toEqual(["Check client_id field"]);
    expect((await listAskScoreHistory(mei, { q: "%", page: 1 })).total).toBe(1);
    expect((await listAskScoreHistory(mei, { q: "_", page: 1 })).total).toBe(1);
  });

  it("pages 25 at a time and pulls a page past the end back to the last one", async () => {
    for (let i = 0; i < 27; i++) await ask(mei, "Question " + i, i);
    const first = await listAskScoreHistory(mei, { q: "", page: 1 });
    expect(first.rows).toHaveLength(25);
    expect(first.rows[0]!.question).toBe("Question 26");
    expect(first.pageCount).toBe(2);
    const second = await listAskScoreHistory(mei, { q: "", page: 2 });
    expect(second.rows.map((row) => row.question)).toEqual(["Question 1", "Question 0"]);
    expect((await listAskScoreHistory(mei, { q: "", page: 9 })).page).toBe(2);
  });
});

describe("downloads", () => {
  async function seed() {
    await ask(mei, 'He said "hello", then left', 1, { answer: '=HYPERLINK("http://example.test")\nSecond line, with comma', hiddenAt: new Date() });
    await ask(mei, "@sum question", 2, { answer: "## Heading\n\n| a | b |\n|---|---|\n| 1 | 2 |" });
    await ask(mei, "Not answered yet", 3);
    await ask(wei, "Wei private question", 4, { answer: "Wei private answer" });
    await ask(otherWorkspaceUser, "Other workspace question", 5);
  }

  it("Markdown holds heading, answer and the footer for the caller's own rows, hidden ones included", async () => {
    await seed();
    mocks.requireCtx.mockResolvedValue(mei);
    const res = await markdownExport(new Request("http://localhost/score/questions/export/markdown"));
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(res.headers.get("content-type")).toMatch(/^text\/markdown/);
    expect(res.headers.get("content-disposition")).toMatch(/^attachment; filename="ask-score-\d{4}-\d{2}-\d{2}\.md"$/);
    const body = await res.text();
    expect(body).toContain("## 1 Nov 2026, 10:03 — Not answered yet");
    expect(body).toContain('## 1 Nov 2026, 10:01 — He said "hello", then left\n\n=HYPERLINK("http://example.test")\nSecond line, with comma\n\nAnswered by Score · 1 Nov 2026, 10:01');
    expect(body).toContain("| a | b |\n|---|---|\n| 1 | 2 |\n\nAnswered by Score");
    expect(body.indexOf("Not answered yet")).toBeLessThan(body.indexOf("@sum question"));
    expect(body).not.toMatch(/Wei private|Other workspace/);
  });

  it("CSV quotes every field, doubles quotes, ends lines with CRLF, neutralises formulas and holds only own rows", async () => {
    await seed();
    mocks.requireCtx.mockResolvedValue(mei);
    const res = await csvExport(new Request("http://localhost/score/questions/export/csv"));
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(res.headers.get("content-disposition")).toMatch(/^attachment; filename="ask-score-\d{4}-\d{2}-\d{2}\.csv"$/);
    expect(res.headers.get("x-export-truncated")).toBe("false");
    const body = (await res.text()).replace(BOM, "");
    const lines = body.split("\r\n");
    expect(lines.pop()).toBe("");
    expect(lines[0]).toBe('"asked_at","question","answered_at","answer","status"');
    // Newest first: unanswered, then the @ question, then the quoted one with a formula answer.
    expect(lines[1]).toBe('"2026-11-01T02:03:00.000Z","Not answered yet","","","waiting"');
    expect(lines[2]!.startsWith('"2026-11-01T02:02:00.000Z","\'@sum question"')).toBe(true);
    expect(body).toContain('"He said ""hello"", then left"');
    expect(body).toContain('"\'=HYPERLINK(""http://example.test"")\nSecond line, with comma"');
    expect(body).toContain(',"answered"');
    expect(body).not.toMatch(/Wei private|Other workspace/);
  });

  it("makes the Markdown safe for a viewer: no raw HTML, no scripted links, no remote images", async () => {
    await ask(mei, "Is <b>this</b> safe?", 1, {
      answer: [
        "<script>alert(1)</script> and <img src=x onerror=alert(1)>",
        "[bad](javascript:alert(1)) [data](data:text/html,x) [good](https://score.example.test/a)",
        "![tracker](https://tracker.example.test/pixel.png)",
        "`<kept>` in code",
        "```",
        "<div>fenced</div>",
        "```",
      ].join("\n"),
    });
    mocks.requireCtx.mockResolvedValue(mei);
    const body = await (await markdownExport(new Request("http://localhost/score/questions/export/markdown"))).text();
    expect(body).toContain("Is &lt;b&gt;this&lt;/b&gt; safe?");
    expect(body).toContain("&lt;script&gt;alert(1)&lt;/script&gt; and &lt;img src=x onerror=alert(1)&gt;");
    expect(body).not.toMatch(/javascript:|data:text|pixel\.png|\]\(javascript/);
    expect(body).toContain("bad data [good](https://score.example.test/a)");
    expect(body).toContain("tracker");
    expect(body).toContain("`<kept>` in code");
    expect(body).toContain("```\n<div>fenced</div>\n```");
    expect(body).not.toContain("<script");
  });

  it("dates the file by the Singapore day, not the UTC day", async () => {
    mocks.requireCtx.mockResolvedValue(mei);
    // 20:00 UTC on 30 November is 04:00 on 1 December in Singapore.
    vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-11-30T20:00:00Z") });
    try {
      for (const [handler, ext] of [[csvExport, "csv"], [markdownExport, "md"]] as const) {
        const res = await handler(new Request("http://localhost/score/questions/export"));
        expect(res.headers.get("content-disposition")).toBe('attachment; filename="ask-score-2026-12-01.' + ext + '"');
      }
    } finally {
      vi.useRealTimers();
    }
  });

  it("holds the newest 5000 and says so when there are more", async () => {
    await db.scoreJobLink.createMany({
      data: Array.from({ length: 5001 }, (_, i) => ({
        workspaceId,
        kind: "ASK_SCORE" as const,
        resource: "ask",
        status: "SENT" as const,
        createdById: mei.userId!,
        question: "Cap question " + i,
        createdAt: new Date(base + i * 1000),
      })),
    });
    mocks.requireCtx.mockResolvedValue(mei);
    const csv = await csvExport(new Request("http://localhost/score/questions/export/csv"));
    expect(csv.headers.get("x-export-truncated")).toBe("true");
    const lines = (await csv.text()).split("\r\n").filter((line) => line !== "");
    expect(lines).toHaveLength(5001);
    expect(lines.join("\n")).toContain("Cap question 5000");
    expect(lines.join("\n")).not.toContain("Cap question 0\"");
    const md = await markdownExport(new Request("http://localhost/score/questions/export/markdown"));
    expect(md.headers.get("x-export-truncated")).toBe("true");
    expect(await md.text()).toMatch(/^_This file holds only the newest 5000 matching questions/);
    // A narrower search that fits is not flagged.
    const small = await csvExport(new Request("http://localhost/score/questions/export/csv?q=Cap question 4999"));
    expect(small.headers.get("x-export-truncated")).toBe("false");
  }, 60_000);

  it("narrows to the current search", async () => {
    await seed();
    mocks.requireCtx.mockResolvedValue(mei);
    const body = await (await csvExport(new Request("http://localhost/score/questions/export/csv?q=hello"))).text();
    expect(body).toContain("hello");
    expect(body).not.toContain("Not answered yet");
  });

  it("refuses a signed-out request with JSON and no file", async () => {
    mocks.requireCtx.mockRejectedValue(new PermissionError("Sign in to continue."));
    for (const handler of [csvExport, markdownExport]) {
      const res = await handler(new Request("http://localhost/score/questions/export"));
      expect(res.status).toBe(403);
      expect(res.headers.get("content-disposition")).toBeNull();
      expect(await res.json()).toEqual({ error: "Sign in to continue." });
    }
  });
});
