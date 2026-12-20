import "./load-test-env";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomBytes } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { singaporeDayKey } from "@/lib/deadlines/singapore-day-key";
import { fileInputName } from "@/server/forms/public/file-input-name";
import { idStamp } from "@/server/forms/repeat/id-stamp";
import { readRepeatSections } from "@/server/forms/repeat/read-repeat-sections";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makePdfBytes } from "./helpers/make-pdf-bytes";
import { ips, workspaces, type Row } from "./helpers/paged-form-shared";
import { draftOf } from "./helpers/paged-form-draft-of";
import { makeForm } from "./helpers/paged-form-make";
import { page } from "./helpers/paged-form-page";
import { post } from "./helpers/paged-form-post";

// The fixes of the integration review: each posts to the real routes of a made-up published form. No mail, no network.
let storageDir: string;

beforeAll(async () => {
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-forms-intrev-"));
  process.env.STORAGE_PATH = storageDir;
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  process.env.APP_PUBLIC_URL = "https://forms.example.test";
});

afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
  for (const ip of ips) await db.authAttempt.deleteMany({ where: { OR: [{ key: { startsWith: "form:step:ip:" + ip } }, { key: { startsWith: "form:ip:" + ip } }] } });
  await rm(storageDir, { recursive: true, force: true });
});

const start = (key: string): Row => ({ key, type: "PAGE_BREAK", inputType: "repeat_start", label: "Directors" });
const end = (key: string): Row => ({ key, type: "PAGE_BREAK", inputType: "repeat_end" });
const people = (d: FormData, names: string[], key = "dn") => {
  d.set("repeat:dirs", String(names.length));
  names.forEach((name, index) => d.set("answer:" + key + "#" + index, name));
};

describe("integration review fixes", () => {
  it("2: Continue holds the person on a page whose entry is wrong", async () => {
    const rows: Row[] = [{ key: "p2", type: "PAGE_BREAK", label: "People" }, start("dirs"), { key: "dn", required: true }, end("dirs_end"), { key: "p3", type: "PAGE_BREAK", label: "End" }, { key: "z" }];
    const made = await makeForm("rev-entry-error", rows);
    const wrong = await post("step", made.publicId, (d) => { page(d, "p2", ["dn"], null); people(d, [""]); });
    expect(wrong.searchParams.get("page")).toBe("p2");
    expect(wrong.searchParams.get("msg")).toBe("invalid");
    const right = await post("step", made.publicId, (d) => { page(d, "p2", ["dn"], null); people(d, ["Ann"]); });
    expect(right.searchParams.get("page")).toBe("p3");
  });

  it("1: removing a person on one page moves another page's person choice with them", async () => {
    const rows: Row[] = [start("dirs"), { key: "dn" }, end("dirs_end"), { key: "p2", type: "PAGE_BREAK", label: "Signer" }, { key: "who", type: "DROPDOWN", validation: { optionsFromRepeatFieldKey: "dn" } }];
    const made = await makeForm("rev-remove-choice", rows);
    const one = await post("step", made.publicId, (d) => { page(d, "", ["dn"], null); people(d, ["Ann", "Bo", "Cy"]); });
    const token = one.searchParams.get("draft");
    await post("step", made.publicId, (d) => { page(d, "p2", ["who"], token, "back"); d.set("answer:who", "new-person:2"); });
    expect((await draftOf(token)).answers).toMatchObject({ who: "new-person:2" });
    await post("entries", made.publicId, (d) => { page(d, "", ["dn"], token); people(d, ["Ann", "Bo", "Cy"]); d.set("entry", "remove:dirs:0"); });
    expect((await draftOf(token)).answers).toMatchObject({ dn: ["Bo", "Cy"], who: "new-person:1" });
  });

  it("4: a page that depends on a hidden question's default is not skipped", async () => {
    const rows: Row[] = [
      { key: "name" }, { key: "src", type: "HIDDEN", validation: { defaultValue: "x" } },
      { key: "p2", type: "PAGE_BREAK", label: "Later" }, { key: "b", condition: { fieldKey: "src", operator: "equals", value: "x" } },
    ];
    const made = await makeForm("rev-hidden-default", rows);
    const url = await post("step", made.publicId, (d) => { page(d, "", ["name"], null); d.set("answer:name", "Ann"); });
    expect(url.searchParams.get("page")).toBe("p2");
  });

  it("7: an always-today date saved on an earlier page is today when sent", async () => {
    const rows: Row[] = [{ key: "since", inputType: "date", validation: { alwaysDefaultToday: true } }, { key: "p2", type: "PAGE_BREAK", label: "Last" }, { key: "name" }];
    const made = await makeForm("rev-always-today", rows);
    const one = await post("step", made.publicId, (d) => { page(d, "", ["since"], null); d.set("answer:since", "2020-01-02"); });
    const token = one.searchParams.get("draft");
    expect((await draftOf(token)).answers).toMatchObject({ since: "2020-01-02" });
    const done = await post("submit", made.publicId, (d) => { page(d, "p2", ["name"], token); d.set("answer:name", "Ann"); d.set("submitToken", "t-" + randomBytes(6).toString("hex")); });
    expect(done.searchParams.get("done")).toBe("1");
    const submission = await db.formSubmission.findFirstOrThrow({ where: { formId: made.formId } });
    expect(submission.answers).toMatchObject({ since: singaporeDayKey(new Date()) });
  });

  it("8: removing a file from an out-of-date page asks the saved IDs again, never moves them to another person", async () => {
    const rows: Row[] = [start("dirs"), { key: "dn" }, { key: "nric" }, end("dirs_end")];
    const made = await makeForm("rev-remove-file-ids", rows);
    const ids = ["S1234567D", "S0000001I", "S0000002G"];
    const all = (d: FormData) => { d.set("repeat:dirs", "3"); ids.forEach((id, i) => { d.set("answer:dn#" + i, "P" + i); d.set("answer:nric#" + i, id); }); };
    const one = await post("step", made.publicId, (d) => { page(d, "", ["dn", "nric"], null); all(d); });
    const token = one.searchParams.get("draft");
    const section = readRepeatSections(await db.formField.findMany({ where: { formId: made.formId }, orderBy: { position: "asc" } }))[0]!;
    const stamp = idStamp(section, (await draftOf(token)).answers as Record<string, unknown>);
    // Another tab removes the first person: the draft holds two.
    await post("entries", made.publicId, (d) => { page(d, "", ["dn", "nric"], token); all(d); d.set("idstamp:dirs", stamp); d.set("entry", "remove:dirs:0"); });
    // This tab still shows three people with blank ID boxes and presses a Remove on a file.
    await post("remove-file", made.publicId, (d) => {
      page(d, "", ["dn", "nric"], token);
      d.set("repeat:dirs", "3");
      for (let i = 0; i < 3; i++) d.set("answer:dn#" + i, "P" + i);
      d.set("idstamp:dirs", stamp);
      d.set("removeUpload", "none");
    });
    const slots = ((await draftOf(token)).answers as { nric?: { encrypted?: string }[] }).nric ?? [];
    expect(slots.filter((slot) => slot && slot.encrypted)).toEqual([]);
  });

  it("9: Continue counts the files a question already keeps", async () => {
    const rows: Row[] = [{ key: "doc", type: "FILE_UPLOAD", validation: { allowMultipleFiles: true } }, { key: "p2", type: "PAGE_BREAK", label: "Next" }, { key: "name" }];
    const made = await makeForm("rev-file-limit", rows);
    const pdf = async (n: number) => new File([Buffer.from(await makePdfBytes(["Kopi Lane Holdings file " + n]))], "file" + n + ".pdf", { type: "application/pdf" });
    const files = await Promise.all(Array.from({ length: 10 }, (_, n) => pdf(n)));
    const one = await post("step", made.publicId, (d) => { page(d, "", ["doc"], null); for (const file of files) d.append(fileInputName("doc"), file); });
    const token = one.searchParams.get("draft");
    expect(await db.formUpload.count({ where: { formId: made.formId } })).toBe(10);
    const extra = await pdf(11);
    const again = await post("step", made.publicId, (d) => { page(d, "", ["doc"], token); d.append(fileInputName("doc"), extra); });
    expect(await db.formUpload.count({ where: { formId: made.formId } })).toBe(10);
    expect(again.searchParams.get("msg")).toBe("invalid");
  });
});
