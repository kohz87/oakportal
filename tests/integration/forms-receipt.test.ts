import "./load-test-env";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "@/app/(public)/f/[publicId]/answers/route";
import { loadFormPageState } from "@/app/(public)/f/[publicId]/_lib/load-form-page-state";
import { db } from "@/lib/db/client";
import { POST as emailCopyRoute } from "@/app/(public)/f/[publicId]/email-copy/route";
import { handleEmailCopyPost } from "@/server/forms/public/receipt/handle-email-copy-post";
import { hashFormToken } from "@/server/forms/hash-form-token";
import { checkReceiptToken } from "@/server/forms/public/receipt/check-receipt-token";
import { makeReceiptToken } from "@/server/forms/public/receipt/make-receipt-token";
import { makeFormPublicCtx } from "@/server/forms/public/make-form-public-ctx";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeResponseFixture } from "./helpers/make-response-fixture";

// Chrome is never started here: the PDF is a fixed stand-in.
vi.mock("@/lib/pdf/html-to-pdf", () => ({ htmlToPdf: async () => new TextEncoder().encode("%PDF-1.4 stub") }));

// Lets one test make the rate check fail the way a database error would.
const rateState = vi.hoisted(() => ({ fail: false }));
vi.mock("@/server/forms/public/receipt/check-receipt-rate", async (original) => {
  const real = await original<typeof import("@/server/forms/public/receipt/check-receipt-rate")>();
  return {
    checkReceiptRate: async (...args: Parameters<typeof real.checkReceiptRate>) => {
      if (rateState.fail) throw new Error("database down");
      return real.checkReceiptRate(...args);
    },
  };
});

let fx: Awaited<ReturnType<typeof makeResponseFixture>>;
let other: Awaited<ReturnType<typeof makeResponseFixture>>;
const NOW = Date.now();

beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "56".repeat(32);
  process.env.MAIL_MODE = "outbox";
  process.env.APP_URL = "https://portal.example.test";
  fx = await makeResponseFixture("forms-receipt");
  other = await makeResponseFixture("forms-receipt-other");
});

afterAll(async () => {
  await deleteTestWorkspace(db, fx.workspaceId);
  await deleteTestWorkspace(db, other.workspaceId);
});

beforeEach(async () => {
  await db.outboxEmail.deleteMany({ where: { workspaceId: fx.workspaceId } });
  await db.authAttempt.deleteMany({ where: { key: { startsWith: "receipt-" } } });
  process.env.APP_URL = "https://portal.example.test";
  process.env.APP_PUBLIC_URL = "https://portal.example.test";
});

const token = (formId: string, submissionId: string, scope: "page" | "mail" = "page", nowMs = Date.now()) => makeReceiptToken({ formId, submissionId, scope, nowMs });
const get = (publicId: string, t: string) => GET(new Request("https://portal.example.test/f/" + publicId + "/answers?t=" + encodeURIComponent(t), { headers: { "x-forwarded-for": "203.0.113.9" } }), { params: Promise.resolve({ publicId }) });
const ctxOf = () => ({ ...makeFormPublicCtx(fx.workspaceId, fx.formId), ip: "203.0.113.20" });
const targetOf = () => ({ publicId: fx.slug, workspaceId: fx.workspaceId, formId: fx.formId });
const AGO = (minutes: number) => Date.now() - minutes * 60_000;
const copyPost = (t: string, extra: Record<string, string> = {}) => {
  const form = new FormData();
  form.set("r", t);
  for (const [key, value] of Object.entries(extra)) form.set(key, value);
  return handleEmailCopyPost(ctxOf(), form, targetOf());
};
const setCompletion = (completion: Record<string, string | boolean>) => db.form.update({ where: { id: fx.formId }, data: { settings: { completion } } });

describe("receipt tokens", () => {
  it("round-trips for its own form and response, in its own scope", () => {
    const t = token("form-1", "resp-1");
    expect(checkReceiptToken(t, "form-1", ["page"], NOW)).toEqual({ submissionId: "resp-1", scope: "page" });
    expect(checkReceiptToken(t, "form-1", ["page", "mail"], NOW + 29 * 60_000)).toEqual({ submissionId: "resp-1", scope: "page" });
  });

  it("refuses a changed mac, another response's id, another form, an expired time and the wrong scope", () => {
    const t = token("form-1", "resp-1");
    const [scope, id, expires, mac] = t.split(".");
    // The first character, not the last: the last of 43 carries only 4 bits, so two spellings can decode to the same bytes.
    const flipped = (mac!.startsWith("A") ? "B" : "A") + mac!.slice(1);
    expect(checkReceiptToken([scope, id, expires, flipped].join("."), "form-1", ["page"], NOW)).toBeNull();
    expect(checkReceiptToken([scope, "resp-2", expires, mac].join("."), "form-1", ["page"], NOW)).toBeNull();
    expect(checkReceiptToken(t, "form-2", ["page"], NOW)).toBeNull();
    expect(checkReceiptToken(t, "form-1", ["page"], NOW + 31 * 60_000)).toBeNull();
    expect(checkReceiptToken(t, "form-1", ["mail"], NOW)).toBeNull();
    expect(checkReceiptToken(token("form-1", "resp-1", "mail"), "form-1", ["page"], NOW)).toBeNull();
    expect(checkReceiptToken(token("form-1", "resp-1", "mail"), "form-1", ["mail"], NOW + 6 * 86_400_000)).not.toBeNull();
    expect(checkReceiptToken("", "form-1", ["page"], NOW)).toBeNull();
    expect(checkReceiptToken("page.x.y.z", "form-1", ["page"], NOW)).toBeNull();
  });
});

describe("the respondent's PDF route", () => {
  it("gives a PDF for a good token, as a download, never cached", async () => {
    const response = await fx.addResponse();
    const reply = await get(fx.slug, token(fx.formId, response.id));
    expect(reply.status).toBe(200);
    expect(reply.headers.get("content-type")).toBe("application/pdf");
    expect(reply.headers.get("content-disposition")).toContain("attachment");
    expect(reply.headers.get("cache-control")).toContain("no-store");
    expect(Buffer.from(await reply.arrayBuffer()).subarray(0, 4).toString()).toBe("%PDF");
  });

  it("answers 404 with no detail for another form's token, a changed or expired token, and a deleted response", async () => {
    const response = await fx.addResponse();
    const foreign = await other.addResponse();
    expect((await get(fx.slug, token(other.formId, foreign.id))).status).toBe(404);
    const old = await get(fx.slug, token(fx.formId, response.id, "page", AGO(40)));
    expect(old.status).toBe(410);
    expect(await old.text()).toBe("This link has expired.");
    expect((await get(fx.slug, token(fx.formId, response.id).replace(response.id, foreign.id))).status).toBe(404);
    expect((await get(fx.slug, "")).status).toBe(404);
    expect((await get("no-such-form", token(fx.formId, response.id))).status).toBe(404);
    const gone = await fx.addResponse({ deletedAt: new Date() });
    const reply = await get(fx.slug, token(fx.formId, gone.id));
    expect(reply.status).toBe(404);
    expect(await reply.text()).toBe("Not found");
  });

  it("is off when the form turned the download actions off, even with a good token", async () => {
    const response = await fx.addResponse();
    await setCompletion({ showPdfActions: false });
    try {
      expect((await get(fx.slug, token(fx.formId, response.id))).status).toBe(404);
    } finally {
      await db.form.update({ where: { id: fx.formId }, data: { settings: {} } });
    }
    expect((await get(fx.slug, token(fx.formId, response.id))).status).toBe(200);
  });

  it("does not make callers with no known address share one limit", async () => {
    const results: number[] = [];
    for (let n = 0; n < 22; n++) {
      const response = await fx.addResponse();
      const reply = await GET(new Request("https://portal.example.test/f/" + fx.slug + "/answers?t=" + encodeURIComponent(token(fx.formId, response.id))), { params: Promise.resolve({ publicId: fx.slug }) });
      results.push(reply.status);
    }
    expect(results.every((status) => status === 200)).toBe(true);
  });

  it("limits how often a response's PDF can be built", async () => {
    const response = await fx.addResponse();
    const t = token(fx.formId, response.id);
    const statuses: number[] = [];
    for (let n = 0; n < 12; n++) statuses.push((await get(fx.slug, t)).status);
    expect(statuses.slice(0, 10).every((status) => status === 200)).toBe(true);
    expect(statuses.slice(10)).toEqual([429, 429]);
  });
});

describe("email me a copy", () => {
  it("sends a 7-day link to the response's own address only, ignores any address in the post, and audits it", async () => {
    const response = await fx.addResponse({ respondentEmail: "Mei.Ling@Example.test" });
    const t = token(fx.formId, response.id);
    const destination = await copyPost(t, { email: "attacker@example.test", to: "attacker@example.test" });
    expect(destination).toContain("msg=copy-sent");
    const rows = await db.outboxEmail.findMany({ where: { workspaceId: fx.workspaceId } });
    expect(rows).toHaveLength(1);
    expect(rows[0]!.to).toEqual(["mei.ling@example.test"]);
    expect(rows[0]!.attachments ?? []).toEqual([]);
    expect(rows[0]!.textBody).toContain("This link works for 7 days.");
    const link = /(https:\/\/portal\.example\.test\/f\/\S+)/.exec(rows[0]!.textBody)?.[1] ?? "";
    const mailToken = decodeURIComponent(new URL(link).searchParams.get("t") ?? "");
    expect(checkReceiptToken(mailToken, fx.formId, ["mail"], NOW)).toEqual({ submissionId: response.id, scope: "mail" });
    // The mailed link works on the download route, and the page token cannot be used to mail again from a mail token.
    expect((await get(fx.slug, mailToken)).status).toBe(200);
    expect(await copyPost(mailToken)).toContain("msg=copy-failed");
    const audit = await db.auditLog.findFirstOrThrow({ where: { resourceId: response.id, action: "FORM_COPY_EMAILED" } });
    expect(JSON.stringify(audit)).not.toContain("example.test");
  });

  it("allows 3 per response an hour, then says so, and sends no more", async () => {
    const response = await fx.addResponse({ respondentEmail: "wei.jie@example.test" });
    const t = token(fx.formId, response.id);
    const results = [];
    for (let n = 0; n < 4; n++) results.push(await copyPost(t));
    expect(results.slice(0, 3).every((path) => path.includes("msg=copy-sent"))).toBe(true);
    expect(results[3]).toContain("msg=copy-limit");
    expect(await db.outboxEmail.count({ where: { workspaceId: fx.workspaceId } })).toBe(3);
  });

  it("limits one address to 5 an hour across responses", async () => {
    const results = [];
    for (let n = 0; n < 6; n++) {
      const response = await fx.addResponse({ respondentEmail: "same.person@example.test" });
      results.push(await copyPost(token(fx.formId, response.id)));
    }
    expect(results.filter((path) => path.includes("msg=copy-sent"))).toHaveLength(5);
    expect(results[5]).toContain("msg=copy-limit");
  });

  it("sends nothing without a stored address, without a public address to link to, or when the form turned the actions off", async () => {
    const noEmail = await fx.addResponse({ respondentEmail: null });
    expect(await copyPost(token(fx.formId, noEmail.id))).toContain("msg=copy-failed");
    const response = await fx.addResponse({ respondentEmail: "arjun@example.test" });
    delete process.env.APP_URL;
    delete process.env.APP_PUBLIC_URL;
    expect(await copyPost(token(fx.formId, response.id))).toContain("msg=copy-failed");
    process.env.APP_URL = "https://portal.example.test";
    process.env.APP_PUBLIC_URL = "https://portal.example.test";
    await setCompletion({ showPdfActions: false });
    try {
      expect(await copyPost(token(fx.formId, response.id))).toContain("msg=copy-failed");
    } finally {
      await db.form.update({ where: { id: fx.formId }, data: { settings: {} } });
    }
    expect(await db.outboxEmail.count({ where: { workspaceId: fx.workspaceId } })).toBe(0);
  });

  it("refuses an expired or wrong-form token", async () => {
    const response = await fx.addResponse({ respondentEmail: "arjun@example.test" });
    expect(await copyPost(token(fx.formId, response.id, "page", AGO(40)))).toContain("msg=copy-failed");
    expect(await copyPost(token(other.formId, response.id))).toContain("msg=copy-failed");
    expect(await db.outboxEmail.count({ where: { workspaceId: fx.workspaceId } })).toBe(0);
  });
});

describe("the confirmation page", () => {
  const stateFor = (input: { receipt: string | null; msg?: "copy-sent" | null }) =>
    loadFormPageState({ workspaceId: fx.workspaceId, formId: fx.formId, draft: null, link: null, done: true, msg: input.msg ?? null, receipt: input.receipt });

  it("shows the form's own title and message with the reference, and both actions", async () => {
    await setCompletion({ successTitle: "Declaration received", successMessage: "Reference: {reference}. We will review it." });
    try {
      const response = await fx.addResponse({ respondentEmail: "mei@example.test" });
      const state = await stateFor({ receipt: token(fx.formId, response.id) });
      if (state.kind !== "thanks") throw new Error("expected the thank-you state");
      expect(state.heading).toBe("Declaration received");
      expect(state.message).toBe("Reference: " + response.id.slice(-8).toUpperCase() + ". We will review it.");
      expect(state.receipt?.downloadHref).toContain("/f/" + fx.slug + "/answers?t=");
      expect(state.receipt?.canEmail).toBe(true);
    } finally {
      await db.form.update({ where: { id: fx.formId }, data: { settings: {} } });
    }
  });

  it("hides both actions when the form turns them off, and offers no email without a stored address", async () => {
    const response = await fx.addResponse({ respondentEmail: null });
    const noEmail = await stateFor({ receipt: token(fx.formId, response.id) });
    if (noEmail.kind !== "thanks") throw new Error("expected the thank-you state");
    expect(noEmail.receipt?.downloadHref).not.toBeNull();
    expect(noEmail.receipt?.canEmail).toBe(false);
    await setCompletion({ showPdfActions: false });
    try {
      const off = await stateFor({ receipt: token(fx.formId, response.id) });
      if (off.kind !== "thanks") throw new Error("expected the thank-you state");
      expect(off.receipt?.downloadHref).toBeNull();
      expect(off.receipt?.canEmail).toBe(false);
    } finally {
      await db.form.update({ where: { id: fx.formId }, data: { settings: {} } });
    }
  });

  it("shows only the plain thanks for a bare address, and says an old link has expired", async () => {
    const bare = await stateFor({ receipt: null });
    if (bare.kind !== "thanks") throw new Error("expected the thank-you state");
    expect(bare.receipt).toBeNull();
    expect(bare.expired).toBe(false);
    expect(bare.heading).toBe("Thank you");
    expect(bare.message).toBe("We have received your answers for ZZ Harbourline onboarding.");
    const response = await fx.addResponse();
    const old = await stateFor({ receipt: token(fx.formId, response.id, "page", AGO(40)) });
    if (old.kind !== "thanks") throw new Error("expected the thank-you state");
    expect(old.receipt).toBeNull();
    expect(old.expired).toBe(true);
    expect(old.message).not.toContain("{reference}");
  });
});

describe("email me a copy keeps the person on the confirmation page", () => {
  const post = (t: string) => {
    const body = new URLSearchParams({ r: t }).toString();
    return emailCopyRoute(
      new Request("https://portal.example.test/f/" + fx.slug + "/email-copy", {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded", "content-length": String(body.length), "x-forwarded-for": "203.0.113.31" },
        body,
      }),
      { params: Promise.resolve({ publicId: fx.slug }) },
    );
  };

  it("still sends after the form has closed", async () => {
    const response = await fx.addResponse({ respondentEmail: "closed.form@example.test" });
    await db.form.update({ where: { id: fx.formId }, data: { status: "ARCHIVED" } });
    try {
      const reply = await post(token(fx.formId, response.id));
      expect(reply.headers.get("location")).toContain("msg=copy-sent");
      expect(reply.headers.get("location")).toContain("done=1");
    } finally {
      await db.form.update({ where: { id: fx.formId }, data: { status: "PUBLISHED" } });
    }
  });

  it("answers the general post limit with the receipt and a notice, not the blank form", async () => {
    const response = await fx.addResponse({ respondentEmail: "limit.hit@example.test" });
    const t = token(fx.formId, response.id);
    await db.authAttempt.createMany({ data: Array.from({ length: 601 }, () => ({ key: "form:all:" + hashFormToken(fx.slug) })) });
    try {
      const reply = await post(t);
      const location = reply.headers.get("location") ?? "";
      expect(location).toContain("done=1");
      expect(location).toContain("msg=copy-limit");
      expect(location).toContain("r=" + encodeURIComponent(t));
    } finally {
      await db.authAttempt.deleteMany({ where: { key: "form:all:" + hashFormToken(fx.slug) } });
    }
    expect(await db.outboxEmail.count({ where: { workspaceId: fx.workspaceId } })).toBe(0);
  });

  const rawPost = (body: string, declared = body.length) =>
    emailCopyRoute(
      new Request("https://portal.example.test/f/" + fx.slug + "/email-copy", {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded", "content-length": String(declared), "x-forwarded-for": "203.0.113.32" },
        body,
      }),
      { params: Promise.resolve({ publicId: fx.slug }) },
    );

  it("never echoes an odd or long receipt value, and does not read a big body when refused", async () => {
    await db.authAttempt.createMany({ data: Array.from({ length: 601 }, () => ({ key: "form:all:" + hashFormToken(fx.slug) })) });
    try {
      const odd = await rawPost(new URLSearchParams({ r: "x".repeat(300) }).toString());
      expect(odd.headers.get("location")).toContain("msg=copy-limit");
      expect(odd.headers.get("location")).not.toContain("r=");
      const good = token(fx.formId, (await fx.addResponse()).id);
      const padded = "r=" + encodeURIComponent(good) + "&pad=" + "x".repeat(100_000);
      const big = await rawPost(padded);
      expect(big.headers.get("location")).not.toContain("r=");
    } finally {
      await db.authAttempt.deleteMany({ where: { key: "form:all:" + hashFormToken(fx.slug) } });
    }
  });

  it("keeps the person on the page with their receipt when something unexpected fails", async () => {
    const response = await fx.addResponse({ respondentEmail: "oops@example.test" });
    const t = token(fx.formId, response.id);
    rateState.fail = true;
    try {
      const reply = await post(t);
      const location = reply.headers.get("location") ?? "";
      expect(location).toContain("done=1");
      expect(location).toContain("msg=copy-failed");
      expect(location).toContain("r=" + encodeURIComponent(t));
    } finally {
      rateState.fail = false;
    }
  });
});
