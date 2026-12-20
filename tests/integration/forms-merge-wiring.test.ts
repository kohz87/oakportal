import "./load-test-env";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { fileInputName } from "@/server/forms/public/file-input-name";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makePdfBytes } from "./helpers/make-pdf-bytes";
import { ips, workspaces, type Row } from "./helpers/paged-form-shared";
import { draftOf } from "./helpers/paged-form-draft-of";
import { makeForm } from "./helpers/paged-form-make";
import { page } from "./helpers/paged-form-page";
import { post } from "./helpers/paged-form-post";

// The merged form parts as one: an entry add or a file removal on a later page keeps the earlier pages' answers, keeps the page
// parameter, and counts against the page-step limit. Made-up data only; nothing here sends mail or fetches.
let storageDir: string;

beforeAll(async () => {
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-forms-merge-wiring-"));
  process.env.STORAGE_PATH = storageDir;
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  process.env.APP_PUBLIC_URL = "https://forms.example.test";
});

afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
  for (const ip of ips) await db.authAttempt.deleteMany({ where: { OR: [{ key: { startsWith: "form:step:ip:" + ip } }, { key: { startsWith: "form:ip:" + ip } }] } });
  await rm(storageDir, { recursive: true, force: true });
});

const SECTION: Row[] = [
  { key: "name", required: true },
  { key: "p2", type: "PAGE_BREAK", label: "People" },
  { key: "dirs", type: "PAGE_BREAK", inputType: "repeat_start", label: "Directors" },
  { key: "dn", label: "Director name" },
  { key: "dirs_end", type: "PAGE_BREAK", inputType: "repeat_end" },
];

describe("entries and file removal on a paged form", () => {
  it("adding an entry on page 2 keeps page 1's answer and the page, and uses the step limit", async () => {
    const made = await makeForm("wire-entries", SECTION);
    const ip = "198.51.100.77";
    ips.push(ip);
    const first = await post("step", made.publicId, (d) => { page(d, "", ["name"], null); d.set("answer:name", "Ann Tan"); }, "198.51.100.76");
    ips.push("198.51.100.76");
    const token = first.searchParams.get("draft");
    const url = await post("entries", made.publicId, (d) => {
      page(d, "p2", ["dn"], token);
      d.set("repeat:dirs", "1");
      d.set("answer:dn#0", "Bo Li");
      d.set("entry", "add:dirs");
    }, ip);
    expect(url.searchParams.get("page")).toBe("p2");
    expect(url.searchParams.get("msg")).toBe("entries");
    const answers = (await draftOf(url.searchParams.get("draft"))).answers;
    expect(answers).toMatchObject({ name: "Ann Tan", dn: ["Bo Li", ""] });
    expect(await db.authAttempt.count({ where: { key: { startsWith: "form:step:ip:" + ip } } })).toBeGreaterThan(0);
    expect(await db.authAttempt.count({ where: { key: { startsWith: "form:ip:" + ip } } })).toBe(0);
  });

  it("a date that is always today is today in every entry, a new one included", async () => {
    const rows: Row[] = [
      { key: "dirs", type: "PAGE_BREAK", inputType: "repeat_start", label: "Directors" },
      { key: "dn", label: "Director name" },
      { key: "since", inputType: "date", validation: { alwaysDefaultToday: true } },
      { key: "dirs_end", type: "PAGE_BREAK", inputType: "repeat_end" },
    ];
    const made = await makeForm("wire-today", rows);
    const url = await post("entries", made.publicId, (d) => { d.set("repeat:dirs", "1"); d.set("answer:dn#0", "Bo Li"); d.set("entry", "add:dirs"); });
    const answers = (await draftOf(url.searchParams.get("draft"))).answers as { since: string[] };
    expect(answers.since).toHaveLength(2);
    expect(new Set(answers.since).size).toBe(1);
    expect(answers.since[0]).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it("removing a kept file on page 2 keeps page 1's answer and opens page 2", async () => {
    const rows: Row[] = [{ key: "name", required: true }, { key: "p2", type: "PAGE_BREAK", label: "Files" }, { key: "email" }, { key: "doc", type: "FILE_UPLOAD" }];
    const made = await makeForm("wire-remove", rows);
    const one = await post("step", made.publicId, (d) => { page(d, "", ["name"], null); d.set("answer:name", "Ann Tan"); });
    const token = one.searchParams.get("draft");
    const pdf = new File([Buffer.from(await makePdfBytes(["Kopi Lane Holdings profile"]))], "profile.pdf", { type: "application/pdf" });
    await post("step", made.publicId, (d) => { page(d, "p2", ["email", "doc"], token, "back"); d.set("answer:email", "ann@example.test"); d.set(fileInputName("doc"), pdf); });
    const upload = await db.formUpload.findFirstOrThrow({ where: { formId: made.formId } });
    const url = await post("remove-file", made.publicId, (d) => {
      page(d, "p2", ["email", "doc"], token);
      d.set("answer:email", "ann@example.test");
      d.set("removeUpload", upload.id);
    });
    expect(url.searchParams.get("msg")).toBe("removed");
    expect(url.searchParams.get("page")).toBe("p2");
    expect((await draftOf(token)).answers).toMatchObject({ name: "Ann Tan", email: "ann@example.test" });
  });
});
