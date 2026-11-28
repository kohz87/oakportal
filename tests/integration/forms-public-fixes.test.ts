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

let storageDir: string;
const workspaces: string[] = [];
const ips: string[] = [];

beforeAll(async () => {
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-forms-fixes-"));
  process.env.STORAGE_PATH = storageDir;
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  process.env.APP_PUBLIC_URL = "https://forms.example.test";
});

afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
  for (const ip of ips) await db.authAttempt.deleteMany({ where: { OR: [{ key: "form:ip:" + ip }, { key: { startsWith: "form:ip:" + ip + ":" } }] } });
  await rm(storageDir, { recursive: true, force: true });
});

async function publishedForm(label: string) {
  const { workspaceId } = await createTestWorkspace(db, label);
  workspaces.push(workspaceId);
  const form = await db.form.create({
    data: {
      workspaceId,
      title: "Kopi Lane Holdings onboarding",
      slug: "kopi-" + randomBytes(4).toString("hex"),
      publicId: "kl-" + randomBytes(6).toString("hex"),
      status: "PUBLISHED",
    },
  });
  const base = { workspaceId, formId: form.id };
  await db.formField.create({ data: { ...base, type: "SHORT_TEXT", key: "full_name", label: "Full name", isRequired: true, position: 1, options: { choices: [], mapTo: "contact.fullName", presetId: null } } });
  await db.formField.create({ data: { ...base, type: "SHORT_TEXT", key: "nric", label: "NRIC or FIN number", position: 2, options: { choices: [], mapTo: "contact.idNumber", presetId: null } } });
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

// Rate-limit keys are global rows, so each call gets an address no other test file uses: a random block in the
// 100.64.0.0/10 range chosen once per file plus a counter (never a random last octet, which can repeat).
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

describe("public forms: fixes", () => {
  it("keeps the answers on a new draft when a submit fails validation", async () => {
    const made = await publishedForm("forms-invalid");
    const ip = ipFor();
    const res = await submitPost(formPost("/f/" + made.form.publicId + "/submit", [["answer:full_name", ""], ["answer:nric", "S1234567D"]], ip), params(made.form.publicId));
    const to = locationOf(res);
    expect(to.searchParams.get("msg")).toBe("invalid");
    expect(to.searchParams.get("draft")?.length ?? 0).toBeGreaterThan(20);
    expect(await db.formDraft.count({ where: { formId: made.form.id } })).toBe(1);
    expect(await db.formSubmission.count({ where: { formId: made.form.id } })).toBe(0);
  });

  it("keeps the stored ID number when a draft is saved again with that input blank", async () => {
    const made = await publishedForm("forms-keep-id");
    const ip = ipFor();
    const first = await saveDraftPost(formPost("/f/" + made.form.publicId + "/save-draft", [["answer:full_name", "Mei Ling Tan"], ["answer:nric", "S1234567D"]], ip), params(made.form.publicId));
    const token = locationOf(first).searchParams.get("draft") ?? "";
    await saveDraftPost(formPost("/f/" + made.form.publicId + "/save-draft", [["draft", token], ["answer:full_name", "Mei Ling Tan"], ["answer:nric", ""]], ip), params(made.form.publicId));
    const row = await db.formDraft.findFirstOrThrow({ where: { formId: made.form.id } });
    const stored = (row.answers as Record<string, { masked?: string; encrypted?: string }>).nric;
    expect(typeof stored?.encrypted).toBe("string");
  });

  it("a wrong ID on a resumed draft clears the stored ID, marks the question, and keeps the other typed text", async () => {
    const made = await publishedForm("forms-wrong-id");
    await db.formField.create({ data: { workspaceId: made.workspaceId, formId: made.form.id, type: "SHORT_TEXT", key: "contact_email", label: "Contact email", position: 3, options: { choices: [], mapTo: null, presetId: null } } });
    const ip = ipFor();
    const first = await saveDraftPost(formPost("/f/" + made.form.publicId + "/save-draft", [["answer:full_name", "Mei Ling Tan"], ["answer:nric", "S1234567D"]], ip), params(made.form.publicId));
    const token = locationOf(first).searchParams.get("draft") ?? "";
    const res = await submitPost(
      formPost("/f/" + made.form.publicId + "/submit", [["draft", token], ["answer:full_name", "Mei Ling Tan"], ["answer:nric", "bad id!"], ["answer:contact_email", "mei@"]], ip),
      params(made.form.publicId),
    );
    const to = locationOf(res);
    expect(to.searchParams.get("msg")).toBe("invalid");
    const bad = (to.searchParams.get("bad") ?? "").split(",");
    expect(bad).toContain("nric");
    expect(bad).toContain("contact_email");
    expect(to.search).not.toContain("bad+id");
    const row = await db.formDraft.findFirstOrThrow({ where: { formId: made.form.id } });
    const answers = row.answers as Record<string, unknown>;
    // The stored ID is gone; only the "cleared" marker is left, so a later resume still marks the question.
    expect(answers.nric).toEqual({ masked: "Not valid, asked again", cleared: true });
    expect(answers.contact_email).toBe("mei@");
    expect(JSON.stringify(answers)).not.toContain("bad id");
    // The page marks both questions, with their own reasons.
    const state = await loadFormPageState({ workspaceId: made.workspaceId, formId: made.form.id, draft: token, link: null, done: false, msg: "invalid", bad: to.searchParams.get("bad") ?? "" });
    expect(state.kind).toBe("form");
    if (state.kind !== "form") return;
    expect(state.form.fieldErrors.nric).toBe("This ID number was not valid. Enter it again.");
    expect(state.form.fieldErrors.contact_email).toBe("Enter a valid email address.");
    expect(state.form.answers.contact_email).toBe("mei@");
    expect(state.form.answers.nric).toBeUndefined();
    // A later submit with the ID left blank does not bring the old ID back.
    const again = await submitPost(formPost("/f/" + made.form.publicId + "/submit", [["draft", token], ["answer:full_name", "Mei Ling Tan"], ["answer:nric", ""]], ip), params(made.form.publicId));
    expect(locationOf(again).searchParams.get("done")).toBe("1");
    const submission = await db.formSubmission.findFirstOrThrow({ where: { formId: made.form.id } });
    expect(JSON.stringify(submission.answers)).not.toContain("encrypted");
  });

  it("Save draft after a failed submit keeps the new answer and the wrong email stays marked", async () => {
    const made = await publishedForm("forms-save-after-bad");
    await db.formField.create({ data: { workspaceId: made.workspaceId, formId: made.form.id, type: "SHORT_TEXT", key: "contact_email", label: "Contact email", position: 3, options: { choices: [], mapTo: null, presetId: null } } });
    const ip = ipFor();
    const path = "/f/" + made.form.publicId;
    const first = await submitPost(formPost(path + "/submit", [["answer:full_name", ""], ["answer:contact_email", "mei@"]], ip), params(made.form.publicId));
    const token = locationOf(first).searchParams.get("draft") ?? "";
    expect(token.length).toBeGreaterThan(20);
    const res = await saveDraftPost(formPost(path + "/save-draft", [["draft", token], ["answer:full_name", "Mei Ling Tan"], ["answer:contact_email", "mei@"]], ip), params(made.form.publicId));
    const to = locationOf(res);
    expect(to.searchParams.get("msg")).toBe("saved-invalid");
    expect((to.searchParams.get("bad") ?? "").split(",")).toContain("contact_email");
    const row = await db.formDraft.findFirstOrThrow({ where: { formId: made.form.id } });
    expect((row.answers as Record<string, unknown>).full_name).toBe("Mei Ling Tan");
    const state = await loadFormPageState({ workspaceId: made.workspaceId, formId: made.form.id, draft: token, link: null, done: false, msg: "saved-invalid", bad: to.searchParams.get("bad") ?? "" });
    if (state.kind !== "form") throw new Error("expected form");
    expect(state.form.resumeUrl).toContain(token);
    expect(state.form.fieldErrors.contact_email).toBe("Enter a valid email address.");
    expect(state.form.answers.full_name).toBe("Mei Ling Tan");
  });

  it("a cleared wrong ID stays marked on the plain resume link and the keep-it note needs a stored ID", async () => {
    const made = await publishedForm("forms-cleared-id");
    const ip = ipFor();
    const path = "/f/" + made.form.publicId;
    await db.formField.updateMany({ where: { formId: made.form.id, key: "nric" }, data: { type: "SHORT_TEXT" } });
    const first = await saveDraftPost(formPost(path + "/save-draft", [["answer:full_name", "Mei Ling Tan"], ["answer:nric", "S1234567D"]], ip), params(made.form.publicId));
    const token = locationOf(first).searchParams.get("draft") ?? "";
    const input = { workspaceId: made.workspaceId, formId: made.form.id, draft: token, link: null, done: false, msg: null } as const;
    const before = await loadFormPageState(input);
    if (before.kind !== "form") throw new Error("expected form");
    expect(before.form.storedIdKeys).toEqual(["nric"]);
    await submitPost(formPost(path + "/submit", [["draft", token], ["answer:full_name", "Mei Ling Tan"], ["answer:nric", "bad id!"]], ip), params(made.form.publicId));
    const plain = await loadFormPageState(input);
    if (plain.kind !== "form") throw new Error("expected form");
    expect(plain.form.storedIdKeys).toEqual([]);
    expect(plain.form.fieldErrors.nric).toBe("Enter your ID number again.");
  });

  it("stores the personal link on the draft and carries it in the redirect", async () => {
    const made = await publishedForm("forms-link");
    const ip = ipFor();
    const res = await saveDraftPost(formPost("/f/" + made.form.publicId + "/save-draft", [["link", "not-a-real-token"], ["answer:full_name", "Mei Ling Tan"]], ip), params(made.form.publicId));
    expect(locationOf(res).searchParams.get("link")).toBe("not-a-real-token");
    expect((await db.formDraft.findFirstOrThrow({ where: { formId: made.form.id } })).contactLinkId).toBeNull();
  });

  it("records nothing for an unknown public id and nothing once the limit is reached", async () => {
    const ip = ipFor();
    const missing = await saveDraftPost(formPost("/f/kl-unknown/save-draft", [["answer:full_name", "X"]], ip), params("kl-unknown"));
    expect(missing.status).toBe(404);
    expect(await db.authAttempt.count({ where: { OR: [{ key: "form:ip:" + ip }, { key: { startsWith: "form:ip:" + ip + ":" } }] } })).toBe(0);

    const made = await publishedForm("forms-limit");
    await saveDraftPost(formPost("/f/" + made.form.publicId + "/save-draft", [["answer:full_name", "Mei Ling Tan"]], ip), params(made.form.publicId));
    expect(await db.authAttempt.count({ where: { key: "form:ip:" + ip } })).toBe(1);
    await db.authAttempt.createMany({ data: Array.from({ length: 299 }, () => ({ key: "form:ip:" + ip })) });
    const refused = await saveDraftPost(formPost("/f/" + made.form.publicId + "/save-draft", [["answer:full_name", "Mei Ling Tan"]], ip), params(made.form.publicId));
    expect(locationOf(refused).searchParams.get("msg")).toBe("rate");
    expect(await db.authAttempt.count({ where: { key: "form:ip:" + ip } })).toBe(300);
  });
});
