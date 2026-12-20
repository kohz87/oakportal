import "./load-test-env";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomBytes } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { readFieldValidation } from "@/lib/forms/validation/read-field-validation";
import { fileInputName } from "@/server/forms/public/file-input-name";
import { readFormUploadFile } from "@/server/forms/public/read-form-upload-file";
import { uploadLimits } from "@/server/forms/public/upload-limits";
import { POST as uploadPost } from "@/app/(public)/f/[publicId]/upload/route";
import { POST as removePost } from "@/app/(public)/f/[publicId]/remove-file/route";
import { createTestWorkspace } from "./helpers/create-test-workspace";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";

let storageDir: string;
const workspaces: string[] = [];

beforeAll(async () => {
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-forms-rules-uploads-"));
  process.env.STORAGE_PATH = storageDir;
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  process.env.APP_PUBLIC_URL = "https://forms.example.test";
});

afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
  await rm(storageDir, { recursive: true, force: true });
});

// A made-up published form with one file question carrying the given validation (Oakcloud key names).
async function formWithFiles(label: string, validation: Record<string, unknown>) {
  const { workspaceId } = await createTestWorkspace(db, label);
  workspaces.push(workspaceId);
  const form = await db.form.create({
    data: {
      workspaceId,
      title: "ZZ UX TEST uploads",
      slug: "zz-uploads-" + randomBytes(4).toString("hex"),
      publicId: "zz-" + randomBytes(6).toString("hex"),
      status: "PUBLISHED",
    },
  });
  await db.formField.create({
    data: {
      workspaceId,
      formId: form.id,
      type: "FILE_UPLOAD",
      key: "docs",
      label: "Documents",
      position: 1,
      options: { choices: [], mapTo: null, presetId: null },
      validation: validation as object,
    },
  });
  return { workspaceId, form };
}

// A made-up file: a real header, then zero fill up to the given size.
function madeFile(header: number[] | string, size: number, name: string): File {
  const head = typeof header === "string" ? Buffer.from(header) : Buffer.from(header);
  return new File([Buffer.concat([head, Buffer.alloc(Math.max(0, size - head.length))])], name);
}

const PDF = "%PDF-1.4\n";
const HEIC = [0, 0, 0, 24, 0x66, 0x74, 0x79, 0x70, 0x68, 0x65, 0x69, 0x63, 0, 0, 0, 0, 0x6d, 0x69, 0x66, 0x31, 0x68, 0x65, 0x69, 0x63];
const CFB = [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1];
const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52, 0, 0, 0, 1, 0, 0, 0, 1, 8, 6, 0, 0, 0];

// A real multipart post, the way a browser sends it.
async function post(path: string, build: (data: FormData) => void): Promise<Request> {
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
const limited = { maxFileSizeMb: 1, allowedMimeTypes: ["application/pdf", "image/heic"], allowMultipleFiles: true };

// Uploads one file to the form, on the draft named by token (or a new draft); returns the draft token the page is sent back with.
async function uploadTo(publicId: string, file: File, token: string | null): Promise<string> {
  const res = await uploadPost(
    await post("/f/" + publicId + "/upload", (data) => {
      data.set("fieldKey", "docs");
      if (token) data.set("draft", token);
      data.set(fileInputName("docs"), file);
    }),
    params(publicId),
  );
  return new URL(res.headers.get("location") ?? "", "http://forms.test").searchParams.get("draft") ?? "";
}

describe("per-question upload rules", () => {
  it("accepts a PDF and refuses a PNG the question does not take", async () => {
    const { form } = await formWithFiles("forms-rules-up-types", limited);
    const token = await uploadTo(form.publicId, madeFile(PDF, 200, "a.pdf"), null);
    expect(token.length).toBeGreaterThan(20);
    await uploadTo(form.publicId, madeFile(PNG, 64, "b.png"), token);
    expect(await db.formUpload.count({ where: { formId: form.id } })).toBe(1);
  });

  it("names the size limit for a file over it", async () => {
    const limits = uploadLimits(readFieldValidation(limited));
    await expect(readFormUploadFile(madeFile(PDF, 2 * 1024 * 1024, "big.pdf"), limits)).rejects.toThrow("The file is larger than 1 MB.");
  });

  it("accepts a HEIC photo when the question lists it, and refuses one when it does not", async () => {
    const limits = uploadLimits(readFieldValidation(limited));
    expect((await readFormUploadFile(madeFile(HEIC, 64, "photo.heic"), limits)).type).toBe("image/heic");
    await expect(readFormUploadFile(madeFile(HEIC, 64, "photo.heic"), uploadLimits(readFieldValidation({})))).rejects.toThrow();
  });

  it("keeps several files, and removing one keeps the others", async () => {
    const { form } = await formWithFiles("forms-rules-up-multi", limited);
    let token = await uploadTo(form.publicId, madeFile(PDF, 200, "one.pdf"), null);
    token = await uploadTo(form.publicId, madeFile(PDF, 200, "two.pdf"), token);
    token = await uploadTo(form.publicId, madeFile(PDF, 200, "three.pdf"), token);
    const kept = await db.formUpload.findMany({ where: { formId: form.id }, orderBy: { createdAt: "asc" } });
    expect(kept).toHaveLength(3);
    await removePost(
      await post("/f/" + form.publicId + "/remove-file", (data) => {
        data.set("removeUpload", kept[1]!.id);
        data.set("draft", token);
      }),
      params(form.publicId),
    );
    const left = await db.formUpload.findMany({ where: { formId: form.id } });
    expect(left.map((row) => row.id).sort()).toEqual([kept[0]!.id, kept[2]!.id].sort());
  });

  it("replaces the first file when several files are not allowed", async () => {
    const { form } = await formWithFiles("forms-rules-up-single", { allowedMimeTypes: ["application/pdf"] });
    const token = await uploadTo(form.publicId, madeFile(PDF, 200, "one.pdf"), null);
    await uploadTo(form.publicId, madeFile(PDF, 200, "two.pdf"), token);
    expect(await db.formUpload.count({ where: { formId: form.id } })).toBe(1);
  });

  it("with nothing set, refuses a CFB file that is not Word or Excel and accepts a PDF", async () => {
    const limits = uploadLimits(readFieldValidation({}));
    await expect(readFormUploadFile(madeFile(CFB, 1024, "odd.doc"), limits)).rejects.toThrow();
    expect((await readFormUploadFile(madeFile(PDF, 200, "ok.pdf"), limits)).type).toBe("application/pdf");
  });

  it("holds an imported 100 MB limit to 25 MB", () => {
    expect(uploadLimits(readFieldValidation({ maxFileSizeMb: 100 })).maxMb).toBe(25);
  });

  it("refuses to remove a file that belongs to another draft, and leaves it kept", async () => {
    const { form } = await formWithFiles("forms-rules-up-other", limited);
    const mine = await uploadTo(form.publicId, madeFile(PDF, 200, "mine.pdf"), null);
    await uploadTo(form.publicId, madeFile(PDF, 200, "theirs.pdf"), null);
    const rows = await db.formUpload.findMany({ where: { formId: form.id }, orderBy: { createdAt: "asc" } });
    expect(rows).toHaveLength(2);
    // My draft token with the other respondent's upload id: nothing is removed.
    const res = await removePost(
      await post("/f/" + form.publicId + "/remove-file", (data) => {
        data.set("removeUpload", rows[1]!.id);
        data.set("draft", mine);
      }),
      params(form.publicId),
    );
    // The page opens again with a plain notice, not an error page, and both files are still kept.
    expect(res.status).toBe(303);
    expect(new URL(res.headers.get("location") ?? "", "http://forms.test").searchParams.get("msg")).toBe("failed");
    expect(await db.formUpload.count({ where: { formId: form.id } })).toBe(2);
  });

  it("removes a kept file even when another answer on the page is not valid", async () => {
    const { workspaceId, form } = await formWithFiles("forms-rules-up-bad-mail", limited);
    await db.formField.create({ data: { workspaceId, formId: form.id, type: "SHORT_TEXT", key: "mail", label: "Mail", position: 2, inputType: "email", options: { choices: [], mapTo: null, presetId: null } } });
    const token = await uploadTo(form.publicId, madeFile(PDF, 200, "one.pdf"), null);
    const row = await db.formUpload.findFirstOrThrow({ where: { formId: form.id } });
    const res = await removePost(
      await post("/f/" + form.publicId + "/remove-file", (data) => {
        data.set("removeUpload", row.id);
        data.set("draft", token);
        data.set("answer:mail", "half-typed@");
      }),
      params(form.publicId),
    );
    expect(res.status).toBe(303);
    expect(await db.formUpload.count({ where: { formId: form.id } })).toBe(0);
  });
});
