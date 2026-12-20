import "./load-test-env";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomBytes } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { POST as saveDraftPost } from "@/app/(public)/f/[publicId]/save-draft/route";
import { POST as submitPost } from "@/app/(public)/f/[publicId]/submit/route";
import { loadFormPageState } from "@/app/(public)/f/[publicId]/_lib/load-form-page-state";
import { createTestWorkspace } from "./helpers/create-test-workspace";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { socketIpHeaders } from "./helpers/socket-ip-headers";

// Made-up form "ZZ UX TEST rules public": the real submit and save-draft routes with the rules of each question.
let storageDir: string;
const workspaces: string[] = [];
const ips: string[] = [];

beforeAll(async () => {
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-forms-rules-public-"));
  process.env.STORAGE_PATH = storageDir;
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  process.env.APP_PUBLIC_URL = "https://forms.example.test";
});

afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
  for (const ip of ips) await db.authAttempt.deleteMany({ where: { OR: [{ key: "form:ip:" + ip }, { key: { startsWith: "form:ip:" + ip + ":" } }] } });
  await rm(storageDir, { recursive: true, force: true });
});

type Q = { key: string; type?: string; inputType?: string | null; isRequired?: boolean; validation?: Record<string, unknown> };

async function publishedForm(label: string, questions: Q[]) {
  const { workspaceId } = await createTestWorkspace(db, label);
  workspaces.push(workspaceId);
  const form = await db.form.create({
    data: { workspaceId, title: "ZZ UX TEST rules public", slug: "zz-rules-" + randomBytes(4).toString("hex"), publicId: "zr-" + randomBytes(6).toString("hex"), status: "PUBLISHED" },
  });
  let position = 1;
  for (const q of questions) {
    await db.formField.create({
      data: {
        workspaceId,
        formId: form.id,
        type: (q.type ?? "SHORT_TEXT") as "SHORT_TEXT",
        key: q.key,
        label: q.key,
        isRequired: q.isRequired ?? false,
        position: position++,
        inputType: q.inputType ?? null,
        validation: (q.validation ?? {}) as object,
        options: { choices: [], mapTo: null, presetId: null },
      },
    });
  }
  return { workspaceId, form };
}

function formPost(path: string, pairs: [string, string][], ip: string): Request {
  const body = new URLSearchParams(pairs).toString();
  return new Request("http://forms.test" + path, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded", "content-length": String(Buffer.byteLength(body)), ...socketIpHeaders(ip) },
    body,
  });
}

const ipBlock = "100." + (64 + Math.floor(Math.random() * 64)) + "." + Math.floor(Math.random() * 256) + ".";
let ipCounter = 0;
function ipFor(): string {
  ipCounter += 1;
  const ip = ipBlock + ipCounter;
  ips.push(ip);
  return ip;
}
const params = (publicId: string) => ({ params: Promise.resolve({ publicId }) });
const locationOf = (res: Response) => new URL(res.headers.get("location") ?? "", "http://forms.test");

describe("public form rules, through the real routes", () => {
  it("accepts 800 characters on a question that stores a longest length of 1000 (the old cap was 500)", async () => {
    const made = await publishedForm("rules-long", [{ key: "story", validation: { maxLength: 1000 } }]);
    const res = await submitPost(formPost("/f/" + made.form.publicId + "/submit", [["answer:story", "x".repeat(800)]], ipFor()), params(made.form.publicId));
    expect(locationOf(res).searchParams.get("done")).toBe("1");
    const refused = await submitPost(formPost("/f/" + made.form.publicId + "/submit", [["answer:story", "x".repeat(1001)]], ipFor()), params(made.form.publicId));
    expect(locationOf(refused).searchParams.get("msg")).toBe("invalid");
  });

  it("enforces a date that is relative to another date on the server", async () => {
    const made = await publishedForm("rules-relative", [
      { key: "visit", inputType: "date" },
      { key: "back", inputType: "date", validation: { minDateFieldKey: "visit", minDateOffsetMonths: 1, minDateOffsetDays: 2 } },
    ]);
    const path = "/f/" + made.form.publicId + "/submit";
    const early = await submitPost(formPost(path, [["answer:visit", "2030-01-31"], ["answer:back", "2030-03-01"]], ipFor()), params(made.form.publicId));
    const to = locationOf(early);
    expect(to.searchParams.get("msg")).toBe("invalid");
    // The draft keeps the unfinished answer, so the page (which checks everything after a failed submit) is what marks it.
    const state = await loadFormPageState({ workspaceId: made.workspaceId, formId: made.form.id, draft: to.searchParams.get("draft"), link: null, done: false, msg: "invalid", bad: to.searchParams.get("bad") ?? "" });
    if (state.kind !== "form") throw new Error("expected the form");
    expect(state.form.fieldErrors.back).toBe("Choose 2 Mar 2030 or later.");
    const ok = await submitPost(formPost(path, [["answer:visit", "2030-01-31"], ["answer:back", "2030-03-02"]], ipFor()), params(made.form.publicId));
    expect(locationOf(ok).searchParams.get("done")).toBe("1");
  });

  it("keeps a draft answer that now breaks a rule, and shows it as stored without marking it", async () => {
    const made = await publishedForm("rules-resume", [{ key: "code", validation: { maxLength: 20 } }]);
    const first = await saveDraftPost(formPost("/f/" + made.form.publicId + "/save-draft", [["answer:code", "ABCDEFGHIJ"]], ipFor()), params(made.form.publicId));
    const token = locationOf(first).searchParams.get("draft") ?? "";
    // The rule is tightened after the draft was saved: the stored answer is no longer valid.
    await db.formField.updateMany({ where: { formId: made.form.id, key: "code" }, data: { validation: { maxLength: 5 } } });
    const state = await loadFormPageState({ workspaceId: made.workspaceId, formId: made.form.id, draft: token, link: null, done: false, msg: null });
    if (state.kind !== "form") throw new Error("expected the form");
    expect(state.form.answers.code).toBe("ABCDEFGHIJ");
    expect(state.form.fieldErrors).toEqual({});
  });

  it("lets a form that requires an imported list question still be submitted, and stores a hidden question's default", async () => {
    const made = await publishedForm("rules-list-hidden", [
      { key: "holders", inputType: "shareholding_list", isRequired: true },
      { key: "source", type: "HIDDEN", validation: { defaultValue: "ZZ made-up source" } },
    ]);
    const res = await submitPost(formPost("/f/" + made.form.publicId + "/submit", [], ipFor()), params(made.form.publicId));
    expect(locationOf(res).searchParams.get("done")).toBe("1");
    const row = await db.formSubmission.findFirstOrThrow({ where: { formId: made.form.id } });
    expect((row.answers as Record<string, unknown>).source).toBe("ZZ made-up source");
  });

  it("checks a time posted with its zone and stores it as { time, timezone }", async () => {
    const made = await publishedForm("rules-time", [{ key: "slot", inputType: "time_timezone" }]);
    const path = "/f/" + made.form.publicId + "/submit";
    const bad = await submitPost(formPost(path, [["answer:slot", "late"], ["answer:slot:zone", "Asia/Tokyo"]], ipFor()), params(made.form.publicId));
    expect(locationOf(bad).searchParams.get("msg")).toBe("invalid");
    const ok = await submitPost(formPost(path, [["answer:slot", "2:30 pm"], ["answer:slot:zone", "Asia/Tokyo"]], ipFor()), params(made.form.publicId));
    expect(locationOf(ok).searchParams.get("done")).toBe("1");
    const row = await db.formSubmission.findFirstOrThrow({ where: { formId: made.form.id } });
    expect((row.answers as Record<string, unknown>).slot).toEqual({ time: "14:30", timezone: "Asia/Tokyo" });
  });

  it("stores today for a date that is always today, whatever was posted", async () => {
    const made = await publishedForm("rules-today", [{ key: "signed_on", inputType: "date", validation: { alwaysDefaultToday: true } }]);
    const res = await submitPost(formPost("/f/" + made.form.publicId + "/submit", [["answer:signed_on", "2001-02-03"]], ipFor()), params(made.form.publicId));
    expect(locationOf(res).searchParams.get("done")).toBe("1");
    const row = await db.formSubmission.findFirstOrThrow({ where: { formId: made.form.id } });
    const stored = (row.answers as Record<string, unknown>).signed_on;
    expect(stored).not.toBe("2001-02-03");
    expect(String(stored)).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it("keeps a refused long answer whole, not cut to 5,000 characters", async () => {
    const made = await publishedForm("rules-keep-long", [{ key: "essay", type: "LONG_TEXT", validation: { notContainsText: "Q" } }]);
    // The draft refuses it (a forbidden text is checked even on a draft), so the typed text is kept by the recovery path.
    const long = "x".repeat(7999) + "Q";
    const res = await submitPost(formPost("/f/" + made.form.publicId + "/submit", [["answer:essay", long]], ipFor()), params(made.form.publicId));
    const to = locationOf(res);
    expect(to.searchParams.get("msg")).toBe("invalid");
    const draft = await db.formDraft.findFirstOrThrow({ where: { formId: made.form.id } });
    expect(String((draft.answers as Record<string, unknown>).essay)).toHaveLength(8000);
  });

  it("counts a line break as one character, as the browser's box does", async () => {
    const made = await publishedForm("rules-crlf", [{ key: "note", type: "LONG_TEXT", validation: { maxLength: 10 } }]);
    // Ten characters as the box counts them: nine letters and one line break (posted as CR LF).
    const res = await submitPost(formPost("/f/" + made.form.publicId + "/submit", [["answer:note", "aaaa\r\nbbbbb"]], ipFor()), params(made.form.publicId));
    expect(locationOf(res).searchParams.get("done")).toBe("1");
  });
});
