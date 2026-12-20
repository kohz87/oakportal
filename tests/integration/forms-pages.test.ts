import "./load-test-env";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomBytes } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { FormFieldType } from "@/generated/prisma/enums";
import { db } from "@/lib/db/client";
import { hashFormToken } from "@/server/forms/hash-form-token";
import { POST as stepPost } from "@/app/(public)/f/[publicId]/step/route";
import { createTestWorkspace } from "./helpers/create-test-workspace";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { socketIpHeaders } from "./helpers/socket-ip-headers";

let storageDir: string;
const workspaces: string[] = [];
const ips: string[] = [];

beforeAll(async () => {
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-forms-pages-"));
  process.env.STORAGE_PATH = storageDir;
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  process.env.APP_PUBLIC_URL = "https://forms.example.test";
});

afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
  for (const ip of ips) await db.authAttempt.deleteMany({ where: { key: { startsWith: "form:step:ip:" + ip } } });
  await rm(storageDir, { recursive: true, force: true });
});

// A made-up three-page form: name | About you (email) | Money (amount). Page 1 and 3 have required questions.
async function pagedForm(label: string, settings: Record<string, unknown> = {}) {
  const { workspaceId } = await createTestWorkspace(db, label);
  workspaces.push(workspaceId);
  const form = await db.form.create({
    data: {
      workspaceId,
      title: "Kopi Lane Holdings onboarding",
      slug: "pages-" + randomBytes(4).toString("hex"),
      publicId: "pg-" + randomBytes(6).toString("hex"),
      status: "PUBLISHED",
      settings: settings as never,
    },
  });
  const base = { workspaceId, formId: form.id };
  const rows: { key: string; type: FormFieldType; label: string; isRequired?: boolean; position: number }[] = [
    { key: "name", type: "SHORT_TEXT", label: "Full name", isRequired: true, position: 1 },
    { key: "p2", type: "PAGE_BREAK", label: "About you", position: 2 },
    { key: "email", type: "SHORT_TEXT", label: "Email", position: 3 },
    { key: "p3", type: "PAGE_BREAK", label: "Money", position: 4 },
    { key: "amount", type: "SHORT_TEXT", label: "Amount", isRequired: true, position: 5 },
  ];
  for (const row of rows) {
    await db.formField.create({ data: { ...base, ...row, isRequired: row.isRequired ?? false, options: { choices: [], mapTo: null, presetId: null } } });
  }
  return { workspaceId, form, publicId: form.publicId };
}

function ipFor(): string {
  const ip = "100." + (64 + Math.floor(Math.random() * 64)) + "." + Math.floor(Math.random() * 256) + "." + (1 + Math.floor(Math.random() * 250));
  ips.push(ip);
  return ip;
}

function stepRequest(publicId: string, pairs: [string, string][], ip: string): Request {
  const body = new URLSearchParams(pairs).toString();
  return new Request("http://forms.test/f/" + publicId + "/step", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded", "content-length": String(Buffer.byteLength(body)), ...socketIpHeaders(ip) },
    body,
  });
}

const params = (publicId: string) => ({ params: Promise.resolve({ publicId }) });
const locationOf = (res: Response) => new URL(res.headers.get("location") ?? "", "http://forms.test");

// The draft a page post left behind, read by the token in the redirect.
async function draftAnswers(token: string | null): Promise<Record<string, unknown>> {
  if (!token) throw new Error("no draft token in the redirect");
  const draft = await db.formDraft.findUniqueOrThrow({ where: { draftTokenHash: hashFormToken(token) } });
  return draft.answers as Record<string, unknown>;
}

describe("public forms: paged", () => {
  it("Continue on page 1 saves a carry draft and opens page 2", async () => {
    const { publicId } = await pagedForm("pages-a");
    const ip = ipFor();
    const res = await stepPost(stepRequest(publicId, [["scope", "page"], ["page", ""], ["pageKeys", "name"], ["go", "next"], ["answer:name", "Ann Tan"]], ip), params(publicId));
    expect(res.status).toBe(303);
    const loc = locationOf(res);
    expect(loc.searchParams.get("page")).toBe("p2");
    const answers = await draftAnswers(loc.searchParams.get("draft"));
    expect(answers.name).toBe("Ann Tan");
  });

  it("Continue on page 2 does not wipe page 1's answer (regression: needs onlyKeys)", async () => {
    const { publicId } = await pagedForm("pages-b");
    const ip = ipFor();
    const first = await stepPost(stepRequest(publicId, [["scope", "page"], ["page", ""], ["pageKeys", "name"], ["go", "next"], ["answer:name", "Ann Tan"]], ip), params(publicId));
    const token = locationOf(first).searchParams.get("draft");
    const second = await stepPost(stepRequest(publicId, [["scope", "page"], ["page", "p2"], ["pageKeys", "email"], ["go", "next"], ["draft", token ?? ""], ["answer:email", "ann@example.test"]], ip), params(publicId));
    expect(locationOf(second).searchParams.get("page")).toBe("p3");
    const answers = await draftAnswers(locationOf(second).searchParams.get("draft"));
    expect(answers.name).toBe("Ann Tan");
    expect(answers.email).toBe("ann@example.test");
  });

  it("Back saves the page's typed answer and goes to the page before", async () => {
    const { publicId } = await pagedForm("pages-c");
    const ip = ipFor();
    const first = await stepPost(stepRequest(publicId, [["scope", "page"], ["page", ""], ["pageKeys", "name"], ["go", "next"], ["answer:name", "Ann Tan"]], ip), params(publicId));
    const token = locationOf(first).searchParams.get("draft");
    const back = await stepPost(stepRequest(publicId, [["scope", "page"], ["page", "p2"], ["pageKeys", "email"], ["go", "back"], ["draft", token ?? ""], ["answer:email", "typed@example.test"]], ip), params(publicId));
    const loc = locationOf(back);
    expect(loc.searchParams.get("page")).toBeNull();
    const answers = await draftAnswers(loc.searchParams.get("draft"));
    expect(answers.name).toBe("Ann Tan");
    expect(answers.email).toBe("typed@example.test");
  });

  it("Continue with a required answer empty stays on the page and marks only that question", async () => {
    const { publicId } = await pagedForm("pages-d");
    const ip = ipFor();
    const res = await stepPost(stepRequest(publicId, [["scope", "page"], ["page", ""], ["pageKeys", "name"], ["go", "next"], ["answer:name", ""]], ip), params(publicId));
    const loc = locationOf(res);
    expect(loc.searchParams.get("msg")).toBe("invalid");
    expect(loc.searchParams.get("page")).toBeNull();
    expect(loc.searchParams.get("bad")).toBe("name");
  });

  it("an unknown form answers 404 and the step route needs a declared length (411)", async () => {
    const ip = ipFor();
    const missing = await stepPost(stepRequest("pg-does-not-exist", [["go", "next"]], ip), params("pg-does-not-exist"));
    expect(missing.status).toBe(404);
    const { publicId } = await pagedForm("pages-e");
    const noLength = new Request("http://forms.test/f/" + publicId + "/step", { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded", ...socketIpHeaders(ip) }, body: "go=next" });
    expect((await stepPost(noLength, params(publicId))).status).toBe(411);
  });
});
