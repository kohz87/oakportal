import "./load-test-env";
import { randomBytes } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { POST as saveDraftPost } from "@/app/(public)/f/[publicId]/save-draft/route";
import { POST as submitPost } from "@/app/(public)/f/[publicId]/submit/route";
import { loadFormPageState } from "@/app/(public)/f/[publicId]/_lib/load-form-page-state";
import { ID_NUMBER_MESSAGE, type IdNumberReason } from "@/server/forms/id-number-messages";
import { createTestWorkspace } from "./helpers/create-test-workspace";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { socketIpHeaders } from "./helpers/socket-ip-headers";

const workspaces: string[] = [];
const ips: string[] = [];
const ipBlock = "100." + (64 + Math.floor(Math.random() * 64)) + "." + Math.floor(Math.random() * 256) + ".";

beforeAll(() => {
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  process.env.APP_PUBLIC_URL = "https://forms.example.test";
});

afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
  for (const ip of ips) await db.authAttempt.deleteMany({ where: { OR: [{ key: "form:ip:" + ip }, { key: { startsWith: "form:ip:" + ip + ":" } }] } });
});

async function publishedForm(idRequired: boolean) {
  const { workspaceId } = await createTestWorkspace(db, "forms-id-reason");
  workspaces.push(workspaceId);
  const form = await db.form.create({
    data: { workspaceId, title: "ZZ UX TEST ID reason", slug: "id-" + randomBytes(4).toString("hex"), publicId: "id-" + randomBytes(6).toString("hex"), status: "PUBLISHED" },
  });
  const base = { workspaceId, formId: form.id, type: "SHORT_TEXT" as const };
  await db.formField.create({ data: { ...base, key: "full_name", label: "Full name", position: 1, options: { choices: [], mapTo: "contact.fullName", presetId: null } } });
  await db.formField.create({ data: { ...base, key: "nric", label: "NRIC or FIN number", isRequired: idRequired, position: 2, options: { choices: [], mapTo: "contact.idNumber", presetId: null } } });
  ips.push(ipBlock + (ips.length + 1));
  const ip = ips.at(-1)!;
  const post = async (handler: typeof submitPost, path: string, pairs: [string, string][]) => {
    const body = new URLSearchParams(pairs).toString();
    const request = new Request("http://forms.test/f/" + form.publicId + path, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded", "content-length": String(Buffer.byteLength(body)), ...socketIpHeaders(ip) },
      body,
    });
    const res = await handler(request, { params: Promise.resolve({ publicId: form.publicId }) });
    return new URL(res.headers.get("location") ?? "", "http://forms.test").searchParams;
  };
  const page = async (draft: string, msg: "invalid" | null, bad: string) => {
    const state = await loadFormPageState({ workspaceId, formId: form.id, draft, link: null, done: false, msg, bad });
    if (state.kind !== "form") throw new Error("expected the form");
    return state.form;
  };
  return { formId: form.id, post, page };
}

// A made-up number of the right shape with a wrong check letter, and one that is no ID number at all.
const WRONG: [IdNumberReason, string][] = [
  ["check-letter", "S1234567A"],
  ["invalid", "77!ZZ!42"],
];

describe("a refused ID number outside a repeating section", () => {
  it.each(WRONG)("says why (%s), on the refused page, on a second blank try and on a plain resume, never showing the number", async (reason, typed) => {
    const made = await publishedForm(true);
    const saved = await made.post(saveDraftPost, "/save-draft", [["answer:full_name", "ZZ UX TEST"]]);
    const token = saved.get("draft") ?? "";
    const refused = await made.post(submitPost, "/submit", [["draft", token], ["answer:full_name", "ZZ UX TEST"], ["answer:nric", typed]]);
    const first = await made.page(token, "invalid", refused.get("bad") ?? "");
    expect(first.fieldErrors.nric).toBe(ID_NUMBER_MESSAGE[reason]);
    const again = await made.post(submitPost, "/submit", [["draft", token], ["answer:full_name", "ZZ UX TEST"], ["answer:nric", ""]]);
    const second = await made.page(token, "invalid", again.get("bad") ?? "");
    expect(second.fieldErrors.nric).toBe(ID_NUMBER_MESSAGE[reason]);
    const plain = await made.page(token, null, "");
    expect(plain.fieldErrors.nric).toBe(ID_NUMBER_MESSAGE[reason]);
    const row = await db.formDraft.findFirstOrThrow({ where: { formId: made.formId } });
    expect((row.answers as Record<string, unknown>).nric).toEqual({ masked: "Not valid, asked again", cleared: true, reason });
    const seen = JSON.stringify([row.answers, first, second, plain, refused.toString(), again.toString()]);
    for (const part of [typed, typed.slice(-4), typed.slice(0, 5)]) expect(seen).not.toContain(part);
  });

  it("lets an optional one be left blank after the refusal", async () => {
    const made = await publishedForm(false);
    const saved = await made.post(saveDraftPost, "/save-draft", [["answer:full_name", "ZZ UX TEST"]]);
    const token = saved.get("draft") ?? "";
    await made.post(submitPost, "/submit", [["draft", token], ["answer:full_name", "ZZ UX TEST"], ["answer:nric", "S1234567A"]]);
    const sent = await made.post(submitPost, "/submit", [["draft", token], ["answer:full_name", "ZZ UX TEST"], ["answer:nric", ""]]);
    expect(sent.get("done")).toBe("1");
  });
});
