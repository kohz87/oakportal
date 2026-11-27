import "./load-test-env";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomBytes } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { hashFormToken } from "@/server/forms/hash-form-token";
import { resolveDraftToken } from "@/server/forms/public/resolve-draft-token";
import { resolveFormByPublicId } from "@/server/forms/public/resolve-form-by-public-id";
import { loadFormPageState } from "@/app/(public)/f/[publicId]/_lib/load-form-page-state";
import { POST as saveDraftPost } from "@/app/(public)/f/[publicId]/save-draft/route";
import { POST as submitPost } from "@/app/(public)/f/[publicId]/submit/route";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { createTestWorkspace } from "./helpers/create-test-workspace";
import { socketIpHeaders } from "./helpers/socket-ip-headers";

let storageDir: string;

beforeAll(async () => {
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-forms-"));
  process.env.STORAGE_PATH = storageDir;
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  process.env.APP_PUBLIC_URL = "https://forms.example.test";
});

afterAll(async () => {
  await rm(storageDir, { recursive: true, force: true });
});

// A published form with a name (mapped to the contact name) and an NRIC question (mapped to the contact ID number).
async function publishedForm(label: string, status: "PUBLISHED" | "DRAFT" | "ARCHIVED" = "PUBLISHED") {
  const { workspaceId, ctx } = await createTestWorkspace(db, label);
  const suffix = randomBytes(4).toString("hex");
  const form = await db.form.create({
    data: {
      workspaceId,
      title: "Harbourline Logistics onboarding",
      slug: "harbourline-" + suffix,
      publicId: "hl-" + randomBytes(6).toString("hex"),
      status,
    },
  });
  await db.formField.create({
    data: {
      workspaceId,
      formId: form.id,
      type: "SHORT_TEXT",
      key: "full_name",
      label: "Full name",
      isRequired: true,
      position: 1,
      options: { choices: [], mapTo: "contact.fullName", presetId: null },
    },
  });
  await db.formField.create({
    data: {
      workspaceId,
      formId: form.id,
      type: "SHORT_TEXT",
      key: "nric",
      label: "NRIC or FIN number",
      position: 2,
      options: { choices: [], mapTo: "contact.idNumber", presetId: null },
    },
  });
  return { workspaceId, ctx, form };
}

// A plain urlencoded post, as the browser sends a form without files. The content length is set, as a browser does.
function formPost(path: string, pairs: [string, string][], ip: string, headers: Record<string, string> = {}): Request {
  const body = new URLSearchParams(pairs).toString();
  return new Request("http://forms.test" + path, {
    method: "POST",
    headers: {
      "content-type": "application/x-www-form-urlencoded",
      "content-length": String(Buffer.byteLength(body)),
      ...socketIpHeaders(ip),
      ...headers,
    },
    body,
  });
}

function ipFor(): string {
  return "203.0.113." + (1 + Math.floor(Math.random() * 250));
}

const params = (publicId: string) => ({ params: Promise.resolve({ publicId }) });

describe("public forms: save draft, resume, submit", () => {
  let workspaceId = "";
  const workspaces: string[] = [];
  const keys: string[] = [];

  afterAll(async () => {
    for (const id of workspaces) await deleteTestWorkspace(db, id);
    if (keys.length) await db.authAttempt.deleteMany({ where: { key: { in: keys } } });
  });

  it("saves a draft, resumes it without the ID number, then submits and creates the intake proposal", async () => {
    const made = await publishedForm("forms-flow");
    workspaceId = made.workspaceId;
    workspaces.push(workspaceId);
    const publicId = made.form.publicId;
    const ip = ipFor();

    const saved = await saveDraftPost(
      formPost("/f/" + publicId + "/save-draft", [["answer:full_name", "Mei Ling Tan"], ["answer:nric", "S1234567D"]], ip),
      params(publicId),
    );
    expect(saved.status).toBe(303);
    const savedTo = new URL(saved.headers.get("location") ?? "", "http://forms.test");
    expect(savedTo.searchParams.get("msg")).toBe("saved");
    const token = savedTo.searchParams.get("draft") ?? "";
    expect(token.length).toBeGreaterThan(20);

    const resolved = await resolveDraftToken(token);
    expect(resolved?.formId).toBe(made.form.id);
    const draftRow = await db.formDraft.findFirstOrThrow({ where: { id: resolved?.draftId } });
    expect(JSON.stringify(draftRow.answers)).not.toContain("S1234567D");

    const page = await loadFormPageState({
      workspaceId,
      formId: made.form.id,
      draft: token,
      link: null,
      done: false,
      msg: null,
    });
    expect(page.kind).toBe("form");
    if (page.kind !== "form") throw new Error("expected the form");
    expect(page.form.notice).toBe("resumed");
    expect(page.form.answers).toEqual({ full_name: "Mei Ling Tan" });

    const submitted = await submitPost(
      formPost("/f/" + publicId + "/submit", [["draft", token], ["answer:full_name", "Mei Ling Tan"], ["answer:nric", ""]], ip),
      params(publicId),
    );
    expect(submitted.status).toBe(303);
    expect(new URL(submitted.headers.get("location") ?? "", "http://forms.test").searchParams.get("done")).toBe("1");

    const submissions = await db.formSubmission.findMany({ where: { formId: made.form.id } });
    expect(submissions).toHaveLength(1);
    expect(await db.formDraft.findUnique({ where: { id: resolved?.draftId ?? "" } })).toBeNull();
    const proposal = await db.proposal.findFirstOrThrow({
      where: { workspaceId, sourceRef: submissions[0]?.id },
      include: { fields: true },
    });
    expect(proposal.sourceKind).toBe("FORM");
    expect(proposal.fields).toHaveLength(2);
    const idField = proposal.fields.find((row) => row.fieldKey.includes("idNumber") || row.label.includes("NRIC"));
    expect(JSON.stringify(idField?.incomingValue ?? null)).not.toContain("S1234567D");
  });

  it("refuses a post past the per-address and per-form limit before reading the body", async () => {
    const made = await publishedForm("forms-rate");
    workspaceId = made.workspaceId;
    workspaces.push(workspaceId);
    const publicId = made.form.publicId;
    const ip = ipFor();
    const key = "form:ip:" + ip + ":" + hashFormToken(publicId);
    keys.push(key);
    await db.authAttempt.createMany({ data: Array.from({ length: 60 }, () => ({ key })) });
    const res = await saveDraftPost(formPost("/f/" + publicId + "/save-draft", [["answer:full_name", "Kopi"]], ip), params(publicId));
    expect(res.status).toBe(303);
    expect(new URL(res.headers.get("location") ?? "", "http://forms.test").searchParams.get("msg")).toBe("rate");
    expect(await db.formDraft.count({ where: { formId: made.form.id } })).toBe(0);
  });

  it("answers 404 for an unpublished form and for an unknown public id", async () => {
    const made = await publishedForm("forms-draft", "DRAFT");
    workspaceId = made.workspaceId;
    workspaces.push(workspaceId);
    const publicId = made.form.publicId;
    const res = await saveDraftPost(formPost("/f/" + publicId + "/save-draft", [["answer:full_name", "X"]], ipFor()), params(publicId));
    expect(res.status).toBe(404);
    const page = await loadFormPageState({ workspaceId, formId: made.form.id, draft: null, link: null, done: false, msg: null });
    expect(page.kind).toBe("hidden");
    expect(await resolveFormByPublicId("hl-does-not-exist")).toBeNull();
  });

  it("refuses a post that carries a server action header", async () => {
    const made = await publishedForm("forms-action");
    workspaceId = made.workspaceId;
    workspaces.push(workspaceId);
    const publicId = made.form.publicId;
    const res = await saveDraftPost(
      formPost("/f/" + publicId + "/save-draft", [["answer:full_name", "X"]], ipFor(), { "next-action": "abc" }),
      params(publicId),
    );
    expect(res.status).toBe(403);
  });
});
