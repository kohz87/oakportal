import "./load-test-env";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomBytes } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { fileInputName } from "@/server/forms/public/file-input-name";
import { POST as uploadPost } from "@/app/(public)/f/[publicId]/upload/route";
import { POST as saveDraftPost } from "@/app/(public)/f/[publicId]/save-draft/route";
import { POST as submitPost } from "@/app/(public)/f/[publicId]/submit/route";
import { loadFormPageState } from "@/app/(public)/f/[publicId]/_lib/load-form-page-state";
import { createTestWorkspace } from "./helpers/create-test-workspace";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makePdfBytes } from "./helpers/make-pdf-bytes";

let storageDir: string;
const workspaces: string[] = [];
const REASON = "Upload a PDF, PNG, JPEG, DOCX or XLSX under 25 MB.";

beforeAll(async () => {
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-forms-badfile-"));
  process.env.STORAGE_PATH = storageDir;
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  process.env.APP_PUBLIC_URL = "https://forms.example.test";
});

afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
  await rm(storageDir, { recursive: true, force: true });
});

// A published form: required name, optional email, optional dropdown, one file question.
async function makeForm(label: string) {
  const { workspaceId } = await createTestWorkspace(db, label);
  workspaces.push(workspaceId);
  const form = await db.form.create({
    data: { workspaceId, title: "Harbourline Logistics intake", slug: "hl-" + randomBytes(4).toString("hex"), publicId: "hl-" + randomBytes(6).toString("hex"), status: "PUBLISHED" },
  });
  const field = (type: "SHORT_TEXT" | "DROPDOWN" | "FILE_UPLOAD", key: string, position: number, isRequired = false, choices: string[] = []) =>
    db.formField.create({ data: { workspaceId, formId: form.id, type, key, label: key, isRequired, position, options: { choices, mapTo: null, presetId: null } } });
  await field("SHORT_TEXT", "full_name", 1, true);
  await field("SHORT_TEXT", "contact_email", 2);
  await field("DROPDOWN", "region", 3, false, ["North", "South"]);
  await field("FILE_UPLOAD", "bizfile", 4, true);
  return { workspaceId, form };
}

async function multipartPost(path: string, build: (data: FormData) => void): Promise<Request> {
  const data = new FormData();
  build(data);
  const encoded = new Response(data);
  const body = await encoded.arrayBuffer();
  return new Request("http://forms.test" + path, {
    method: "POST",
    headers: { "content-type": encoded.headers.get("content-type") ?? "", "content-length": String(body.byteLength), "x-forwarded-for": "198.51.100." + (1 + Math.floor(Math.random() * 250)) },
    body,
  });
}

const params = (publicId: string) => ({ params: Promise.resolve({ publicId }) });
const locationOf = (res: Response) => new URL(res.headers.get("location") ?? "", "http://forms.test");
// Not a PDF, PNG, JPEG, DOCX or XLSX (the bytes of an iPhone photo, say): the checks refuse it.
const heic = () => new File([Buffer.from("ftypheic not an allowed type")], "photo.heic", { type: "image/heic" });
async function pdf(): Promise<File> {
  return new File([Buffer.from(await makePdfBytes(["Harbourline Logistics profile"]))], "profile.pdf", { type: "application/pdf" });
}
const pageState = (made: { workspaceId: string; form: { id: string } }, token: string, msg: "saved-invalid" | "uploaded-invalid" | "invalid", bad: string) =>
  loadFormPageState({ workspaceId: made.workspaceId, formId: made.form.id, draft: token, link: null, done: false, msg, bad });

describe("public forms: a rejected file keeps the answers", () => {
  it("Save draft with a bad file saves the answers, marks the file question and shows the resume link", async () => {
    const made = await makeForm("forms-bad-file-save");
    const path = "/f/" + made.form.publicId;
    const first = await saveDraftPost(await multipartPost(path + "/save-draft", (d) => d.set("answer:full_name", "Mei Ling Tan")), params(made.form.publicId));
    const token = locationOf(first).searchParams.get("draft") ?? "";
    const res = await saveDraftPost(
      await multipartPost(path + "/save-draft", (d) => {
        d.set("draft", token);
        d.set("answer:full_name", "Mei Ling Tan");
        d.set("answer:contact_email", "mei.ling@kopilane.example");
        d.set(fileInputName("bizfile"), heic());
      }),
      params(made.form.publicId),
    );
    const to = locationOf(res);
    expect(to.searchParams.get("msg")).toBe("saved-invalid");
    expect(to.searchParams.get("draft")).toBe(token);
    expect(to.searchParams.get("bad")).toBe("bizfile");
    const row = await db.formDraft.findFirstOrThrow({ where: { formId: made.form.id } });
    expect((row.answers as Record<string, unknown>).contact_email).toBe("mei.ling@kopilane.example");
    expect(await db.formUpload.count({ where: { formId: made.form.id } })).toBe(0);
    const state = await pageState(made, token, "saved-invalid", "bizfile");
    if (state.kind !== "form") throw new Error("expected form");
    expect(state.form.fieldErrors).toEqual({ bizfile: REASON });
    expect(state.form.resumeUrl).toContain(token);
  });

  it("Upload with a bad file keeps the typed answers; Upload with a wrong answer stores the file and marks only that answer", async () => {
    const made = await makeForm("forms-bad-file-upload");
    const path = "/f/" + made.form.publicId;
    const bad = await uploadPost(
      await multipartPost(path + "/upload", (d) => {
        d.set("fieldKey", "bizfile");
        d.set("answer:full_name", "Mei Ling Tan");
        d.set(fileInputName("bizfile"), heic());
      }),
      params(made.form.publicId),
    );
    const badTo = locationOf(bad);
    expect(badTo.searchParams.get("msg")).toBe("saved-invalid");
    expect(badTo.searchParams.get("bad")).toBe("bizfile");
    const token = badTo.searchParams.get("draft") ?? "";
    expect((await db.formDraft.findFirstOrThrow({ where: { formId: made.form.id } })).answers).toMatchObject({ full_name: "Mei Ling Tan" });

    const goodPdf = await pdf();
    const good = await uploadPost(
      await multipartPost(path + "/upload", (d) => {
        d.set("fieldKey", "bizfile");
        d.set("draft", token);
        d.set("answer:contact_email", "mei@");
        d.set(fileInputName("bizfile"), goodPdf);
      }),
      params(made.form.publicId),
    );
    const goodTo = locationOf(good);
    expect(goodTo.searchParams.get("msg")).toBe("uploaded-invalid");
    expect(goodTo.searchParams.get("bad")).toBe("contact_email");
    expect(await db.formUpload.count({ where: { formId: made.form.id } })).toBe(1);
    const state = await pageState(made, token, "uploaded-invalid", "contact_email");
    if (state.kind !== "form") throw new Error("expected form");
    // Only the wrong answer is marked; the empty required name is not.
    expect(state.form.fieldErrors).toEqual({ contact_email: "Enter a valid email address." });
  });

  it("Submit with a bad file keeps the answers, submits nothing and marks the file question", async () => {
    const made = await makeForm("forms-bad-file-submit");
    const res = await submitPost(
      await multipartPost("/f/" + made.form.publicId + "/submit", (d) => {
        d.set("answer:full_name", "Mei Ling Tan");
        d.set(fileInputName("bizfile"), heic());
      }),
      params(made.form.publicId),
    );
    const to = locationOf(res);
    expect(to.searchParams.get("msg")).toBe("invalid");
    expect(to.searchParams.get("bad")).toBe("bizfile");
    expect(await db.formSubmission.count({ where: { formId: made.form.id } })).toBe(0);
    expect((await db.formDraft.findFirstOrThrow({ where: { formId: made.form.id } })).answers).toMatchObject({ full_name: "Mei Ling Tan" });
  });

  it("does not keep a dropdown value that is not one of the options", async () => {
    const made = await makeForm("forms-bad-choice");
    const res = await saveDraftPost(
      await multipartPost("/f/" + made.form.publicId + "/save-draft", (d) => {
        d.set("answer:full_name", "Mei Ling Tan");
        d.set("answer:contact_email", "mei@");
        d.set("answer:region", "Atlantis");
      }),
      params(made.form.publicId),
    );
    expect(locationOf(res).searchParams.get("msg")).toBe("saved-invalid");
    const answers = (await db.formDraft.findFirstOrThrow({ where: { formId: made.form.id } })).answers as Record<string, unknown>;
    expect(answers.contact_email).toBe("mei@");
    expect(answers.region).toBeUndefined();
  });
});
