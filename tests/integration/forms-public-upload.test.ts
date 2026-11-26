import "./load-test-env";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomBytes } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { fileInputName } from "@/server/forms/public/file-input-name";
import { POST as uploadPost } from "@/app/(public)/f/[publicId]/upload/route";
import { POST as submitPost } from "@/app/(public)/f/[publicId]/submit/route";
import { createTestWorkspace } from "./helpers/create-test-workspace";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makePdfBytes } from "./helpers/make-pdf-bytes";

let storageDir: string;
const workspaces: string[] = [];

beforeAll(async () => {
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-forms-upload-"));
  process.env.STORAGE_PATH = storageDir;
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  process.env.APP_PUBLIC_URL = "https://forms.example.test";
});

afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
  await rm(storageDir, { recursive: true, force: true });
});

// A published form with one file question (acra_bizfile) and one required text question.
async function formWithFileQuestion(label: string) {
  const { workspaceId } = await createTestWorkspace(db, label);
  workspaces.push(workspaceId);
  const form = await db.form.create({
    data: {
      workspaceId,
      title: "Kopi Lane Holdings document request",
      slug: "kopi-lane-" + randomBytes(4).toString("hex"),
      publicId: "kl-" + randomBytes(6).toString("hex"),
      status: "PUBLISHED",
    },
  });
  await db.formField.create({
    data: { workspaceId, formId: form.id, type: "SHORT_TEXT", key: "full_name", label: "Full name", isRequired: true, position: 1, options: { choices: [], mapTo: null, presetId: null } },
  });
  await db.formField.create({
    data: { workspaceId, formId: form.id, type: "FILE_UPLOAD", key: "acra_bizfile", label: "Latest BizFile", position: 2, options: { choices: [], mapTo: null, presetId: null } },
  });
  return { workspaceId, form };
}

// A real multipart post, the way a browser sends it: the body is serialised and its length declared.
async function multipartPost(path: string, build: (data: FormData) => void): Promise<Request> {
  const data = new FormData();
  build(data);
  const encoded = new Response(data);
  const body = await encoded.arrayBuffer();
  return new Request("http://forms.test" + path, {
    method: "POST",
    headers: {
      "content-type": encoded.headers.get("content-type") ?? "",
      "content-length": String(body.byteLength),
      "x-forwarded-for": "198.51.100." + (1 + Math.floor(Math.random() * 250)),
    },
    body,
  });
}

const params = (publicId: string) => ({ params: Promise.resolve({ publicId }) });

async function pdfFile(name: string): Promise<File> {
  const bytes = await makePdfBytes(["Kopi Lane Holdings Pte. Ltd. business profile"]);
  return new File([Buffer.from(bytes)], name, { type: "application/pdf" });
}

describe("public form file upload over multipart", () => {
  it("uploads a file to a draft, then submit links it to the submission", async () => {
    const { workspaceId, form } = await formWithFileQuestion("forms-up-draft");
    const pdf1 = await pdfFile("bizfile.pdf");
    const up = await uploadPost(
      await multipartPost("/f/" + form.publicId + "/upload", (data) => {
        data.set("fieldKey", "acra_bizfile");
        data.set("answer:full_name", "Mei Ling Tan");
        data.set(fileInputName("acra_bizfile"), pdf1);
      }),
      params(form.publicId),
    );
    expect(up.status).toBe(303);
    const to = new URL(up.headers.get("location") ?? "", "http://forms.test");
    expect(to.searchParams.get("msg")).toBe("uploaded");
    const token = to.searchParams.get("draft") ?? "";
    expect(token.length).toBeGreaterThan(20);
    const stored = await db.formUpload.findMany({ where: { formId: form.id } });
    expect(stored).toHaveLength(1);
    expect(stored[0]?.draftId).not.toBeNull();

    const sub = await submitPost(
      await multipartPost("/f/" + form.publicId + "/submit", (data) => {
        data.set("draft", token);
        data.set("answer:full_name", "Mei Ling Tan");
      }),
      params(form.publicId),
    );
    expect(sub.status).toBe(303);
    expect(new URL(sub.headers.get("location") ?? "", "http://forms.test").searchParams.get("done")).toBe("1");
    const submission = await db.formSubmission.findFirstOrThrow({ where: { formId: form.id, workspaceId } });
    const after = await db.formUpload.findMany({ where: { formId: form.id } });
    expect(after).toHaveLength(1);
    expect(after[0]?.submissionId).toBe(submission.id);
    expect(after[0]?.draftId).toBeNull();
  });

  it("links a file attached at submit, with no draft, to the submission", async () => {
    const { workspaceId, form } = await formWithFileQuestion("forms-up-direct");
    const pdf1 = await pdfFile("profile.pdf");
    const sub = await submitPost(
      await multipartPost("/f/" + form.publicId + "/submit", (data) => {
        data.set("answer:full_name", "Harbourline Logistics");
        data.set(fileInputName("acra_bizfile"), pdf1);
      }),
      params(form.publicId),
    );
    expect(sub.status).toBe(303);
    expect(new URL(sub.headers.get("location") ?? "", "http://forms.test").searchParams.get("done")).toBe("1");
    const submission = await db.formSubmission.findFirstOrThrow({ where: { formId: form.id, workspaceId } });
    const rows = await db.formUpload.findMany({ where: { formId: form.id } });
    expect(rows).toHaveLength(1);
    expect(rows[0]?.submissionId).toBe(submission.id);
  });

  it("refuses a file that is not a real PDF, PNG, JPEG, DOCX or XLSX", async () => {
    const { form } = await formWithFileQuestion("forms-up-bad");
    const fake = new File([Buffer.from("not really a pdf")], "evil.pdf", { type: "application/pdf" });
    const res = await uploadPost(
      await multipartPost("/f/" + form.publicId + "/upload", (data) => {
        data.set("fieldKey", "acra_bizfile");
        data.set(fileInputName("acra_bizfile"), fake);
      }),
      params(form.publicId),
    );
    expect(res.status).toBe(303);
    expect(new URL(res.headers.get("location") ?? "", "http://forms.test").searchParams.get("msg")).not.toBe("uploaded");
    expect(await db.formUpload.count({ where: { formId: form.id } })).toBe(0);
  });
});
