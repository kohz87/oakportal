import "./load-test-env";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomBytes } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { decryptText } from "@/lib/crypto/decrypt-text";
import { nameRepeatChoice } from "@/server/forms/repeat/name-repeat-choice";
import { idStamp } from "@/server/forms/repeat/id-stamp";
import { readRepeatSections } from "@/server/forms/repeat/read-repeat-sections";
import { fileInputName } from "@/server/forms/public/file-input-name";
import { makePdfBytes } from "./helpers/make-pdf-bytes";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { ips, workspaces, type Row } from "./helpers/paged-form-shared";
import { draftOf } from "./helpers/paged-form-draft-of";
import { makeForm } from "./helpers/paged-form-make";
import { page } from "./helpers/paged-form-page";
import { post } from "./helpers/paged-form-post";

// The fixes of the third integration review: each posts to the real routes of a made-up published form. No mail, no network.
let storageDir: string;

beforeAll(async () => {
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-forms-intrev3-"));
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

describe("third integration review fixes", () => {
  const defaultRows: Row[] = [
    { key: "p1", type: "PAGE_BREAK", label: "People" }, start("dirs"), { key: "dn" }, { key: "kind", readOnly: true, validation: { defaultValue: "Ordinary" } },
    { key: "extra", required: true, condition: { fieldKey: "kind", operator: "equals", value: "Ordinary" } }, end("dirs_end"), { key: "p2", type: "PAGE_BREAK", label: "End" }, { key: "z" },
  ];
  const keys = ["dn", "kind", "extra"];
  const withExtra = (d: FormData, names: string[]) => { people(d, names); names.forEach((_, i) => d.set("answer:extra#" + i, "x" + i)); };

  it("1: after Add, Add the read-only default is kept for the new entries, so Continue keeps their dependent answers", async () => {
    const made = await makeForm("rev3-default-kept", defaultRows);
    const one = await post("step", made.publicId, (d) => { page(d, "p1", keys, null, "back"); withExtra(d, ["Ann"]); });
    const token = one.searchParams.get("draft");
    await post("entries", made.publicId, (d) => { page(d, "p1", keys, token); withExtra(d, ["Ann"]); d.set("entry", "add:dirs"); });
    await post("entries", made.publicId, (d) => { page(d, "p1", keys, token); withExtra(d, ["Ann", "Bo"]); d.set("entry", "add:dirs"); });
    expect((await draftOf(token)).answers).toMatchObject({ kind: ["Ordinary", "Ordinary", "Ordinary"] });
    const next = await post("step", made.publicId, (d) => { page(d, "p1", keys, token); withExtra(d, ["Ann", "Bo", "Cy"]); });
    expect(next.searchParams.get("page")).toBe("p2");
    expect((await draftOf(token)).answers).toMatchObject({ extra: ["x0", "x1", "x2"] });
  });

  it("1: the same with Save", async () => {
    const made = await makeForm("rev3-default-save", defaultRows);
    const one = await post("step", made.publicId, (d) => { page(d, "p1", keys, null, "back"); withExtra(d, ["Ann"]); });
    const token = one.searchParams.get("draft");
    await post("entries", made.publicId, (d) => { page(d, "p1", keys, token); withExtra(d, ["Ann"]); d.set("entry", "add:dirs"); });
    await post("entries", made.publicId, (d) => { page(d, "p1", keys, token); withExtra(d, ["Ann", "Bo"]); d.set("entry", "add:dirs"); });
    await post("save-draft", made.publicId, (d) => { page(d, "p1", keys, token); withExtra(d, ["Ann", "Bo", "Cy"]); });
    expect((await draftOf(token)).answers).toMatchObject({ kind: ["Ordinary", "Ordinary", "Ordinary"], extra: ["x0", "x1", "x2"] });
  });

  it("2: a dropdown linked to an ID number stores new-person:N on the same page, and staff read the name by place", async () => {
    const rows: Row[] = [start("dirs"), { key: "dn" }, { key: "nric" }, end("dirs_end"), { key: "who", type: "DROPDOWN", validation: { optionsFromRepeatFieldKey: "dn", optionsFromRepeatFieldIdKey: "nric" } }];
    const made = await makeForm("rev3-id-dropdown-same", rows);
    const done = await post("submit", made.publicId, (d) => {
      page(d, "", ["dn", "nric", "who"], null); d.set("repeat:dirs", "2");
      d.set("answer:dn#0", "Ann"); d.set("answer:nric#0", "S1234567D"); d.set("answer:dn#1", "Bo"); d.set("answer:nric#1", "S0000001I");
      d.set("answer:who", "new-person:1"); d.set("submitToken", "t-" + randomBytes(6).toString("hex"));
    });
    expect(done.searchParams.get("done")).toBe("1");
    const answers = (await db.formSubmission.findFirstOrThrow({ where: { formId: made.formId } })).answers as Record<string, unknown>;
    expect(answers.who).toBe("new-person:1");
    expect(JSON.stringify(answers.who)).not.toContain("S0000001I");
    expect(nameRepeatChoice({ optionsFromRepeatFieldKey: "dn", optionsFromRepeatFieldIdKey: "nric" }, answers.who, answers)).toBe("Bo");
  });

  it("2: and on another page", async () => {
    const rows: Row[] = [start("dirs"), { key: "dn" }, { key: "nric" }, end("dirs_end"), { key: "p2", type: "PAGE_BREAK", label: "Signer" }, { key: "who", type: "DROPDOWN", validation: { optionsFromRepeatFieldKey: "dn", optionsFromRepeatFieldIdKey: "nric" } }];
    const made = await makeForm("rev3-id-dropdown-other", rows);
    const one = await post("step", made.publicId, (d) => {
      page(d, "", ["dn", "nric"], null); d.set("repeat:dirs", "2");
      d.set("answer:dn#0", "Ann"); d.set("answer:nric#0", "S1234567D"); d.set("answer:dn#1", "Bo"); d.set("answer:nric#1", "S0000001I");
    });
    const token = one.searchParams.get("draft");
    const done = await post("submit", made.publicId, (d) => { page(d, "p2", ["who"], token); d.set("answer:who", "new-person:0"); d.set("submitToken", "t-" + randomBytes(6).toString("hex")); });
    expect(done.searchParams.get("done")).toBe("1");
    const answers = (await db.formSubmission.findFirstOrThrow({ where: { formId: made.formId } })).answers as Record<string, unknown>;
    expect(answers.who).toBe("new-person:0");
    expect(nameRepeatChoice({ optionsFromRepeatFieldKey: "dn", optionsFromRepeatFieldIdKey: "nric" }, answers.who, answers)).toBe("Ann");
  });

  it("3: Continue from an out-of-date page stops once with a plain notice, then allows the optional IDs blank", async () => {
    const rows: Row[] = [{ key: "p1", type: "PAGE_BREAK", label: "People" }, start("dirs"), { key: "dn" }, { key: "nric" }, end("dirs_end"), { key: "p2", type: "PAGE_BREAK", label: "End" }, { key: "z" }];
    const made = await makeForm("rev3-dropped-ids", rows);
    const both = (d: FormData, ids: string[]) => { d.set("repeat:dirs", "2"); ["Ann", "Bo"].forEach((n, i) => { d.set("answer:dn#" + i, n); d.set("answer:nric#" + i, ids[i]!); }); };
    const one = await post("step", made.publicId, (d) => { page(d, "p1", ["dn", "nric"], null, "back"); both(d, ["S1234567D", "S0000001I"]); });
    const token = one.searchParams.get("draft");
    const section = readRepeatSections(await db.formField.findMany({ where: { formId: made.formId }, orderBy: { position: "asc" } }))[0]!;
    const oldStamp = idStamp(section, (await draftOf(token)).answers as Record<string, unknown>);
    // Another tab drops the first person, then this old page presses Continue with blank ID boxes.
    await post("entries", made.publicId, (d) => { page(d, "p1", ["dn", "nric"], token); both(d, ["", ""]); d.set("idstamp:dirs", oldStamp); d.set("entry", "remove:dirs:0"); });
    const stale = await post("step", made.publicId, (d) => { page(d, "p1", ["dn", "nric"], token); both(d, ["", ""]); d.set("idstamp:dirs", oldStamp); });
    expect(stale.searchParams.get("page")).toBe("p1");
    expect(stale.searchParams.get("msg")).toBe("ids-dropped");
    const fresh = idStamp(section, (await draftOf(token)).answers as Record<string, unknown>);
    const again = await post("step", made.publicId, (d) => { page(d, "p1", ["dn", "nric"], token); both(d, ["", ""]); d.set("idstamp:dirs", fresh); });
    expect(again.searchParams.get("page")).toBe("p2");
  });

  it("4: the same Remove posted twice leaves the other saved answers of the entries aligned", async () => {
    const rows: Row[] = [start("dirs"), { key: "dn" }, { key: "role", readOnly: true, validation: { defaultValue: "x" } }, end("dirs_end")];
    const made = await makeForm("rev3-remove-twice-roles", rows);
    const four = ["Ann", "Bo", "Cy", "Di"];
    const one = await post("step", made.publicId, (d) => { page(d, "", ["dn", "role"], null); people(d, four); });
    const token = one.searchParams.get("draft");
    const row = await draftOf(token);
    await db.formDraft.update({ where: { id: row.id }, data: { answers: { ...(row.answers as object), role: ["r0", "r1", "r2", "r3"] } } });
    const remove = (d: FormData) => { page(d, "", ["dn", "role"], token); people(d, four); d.set("entry", "remove:dirs:0"); };
    await post("entries", made.publicId, remove);
    await post("entries", made.publicId, remove);
    expect((await draftOf(token)).answers).toMatchObject({ dn: ["Bo", "Cy", "Di"], role: ["r1", "r2", "r3"] });
  });

  it("page of a failed post: a wrong question on a page that exists only through a hidden default sends the person to its page", async () => {
    const rows: Row[] = [
      { key: "name" }, { key: "src", type: "HIDDEN", validation: { defaultValue: "x" } },
      { key: "p2", type: "PAGE_BREAK", label: "Middle", condition: { fieldKey: "src", operator: "equals", value: "x" } }, { key: "b", required: true },
      { key: "p3", type: "PAGE_BREAK", label: "Last" }, { key: "z" },
    ];
    const made = await makeForm("rev3-failed-page", rows);
    const failed = await post("submit", made.publicId, (d) => { page(d, "p3", ["z"], null); d.set("answer:z", "q"); d.set("submitToken", "t-" + randomBytes(6).toString("hex")); });
    expect(failed.searchParams.get("done")).toBeNull();
    expect(failed.searchParams.get("page")).toBe("p2");
  });

  it("the entries route counts the files a question already keeps (ten at most)", async () => {
    const rows: Row[] = [start("dirs"), { key: "dn" }, end("dirs_end"), { key: "doc", type: "FILE_UPLOAD", validation: { allowMultipleFiles: true } }];
    const made = await makeForm("rev3-entries-file-limit", rows);
    const pdf = async (n: number) => new File([Buffer.from(await makePdfBytes(["Kopi Lane Holdings entries file " + n]))], "file" + n + ".pdf", { type: "application/pdf" });
    const files = await Promise.all(Array.from({ length: 10 }, (_, n) => pdf(n)));
    const one = await post("step", made.publicId, (d) => { page(d, "", ["dn", "doc"], null); people(d, ["Ann"]); for (const file of files) d.append(fileInputName("doc"), file); });
    const token = one.searchParams.get("draft");
    expect(await db.formUpload.count({ where: { formId: made.formId } })).toBe(10);
    const extra = await pdf(11);
    await post("entries", made.publicId, (d) => { page(d, "", ["dn", "doc"], token); people(d, ["Ann"]); d.set("entry", "add:dirs"); d.append(fileInputName("doc"), extra); });
    expect(await db.formUpload.count({ where: { formId: made.formId } })).toBe(10);
  });

  const idRows: Row[] = [start("dirs"), { key: "dn" }, { key: "nric" }, end("dirs_end")];
  const withIds = (d: FormData, rowsOf: [string, string][]) => {
    d.set("repeat:dirs", String(rowsOf.length));
    rowsOf.forEach(([name, id], i) => { d.set("answer:dn#" + i, name); d.set("answer:nric#" + i, id); });
  };
  const idOf = async (token: string | null) => {
    const stored = ((await draftOf(token)).answers as { nric?: { encrypted?: string }[] }).nric ?? [];
    return stored.map((slot) => (slot && slot.encrypted ? decryptText(slot.encrypted) : ""));
  };

  it("5: Remove from a page that does not know about an Add keeps each saved ID with its person", async () => {
    const made = await makeForm("rev3-remove-after-add", idRows);
    const one = await post("step", made.publicId, (d) => { page(d, "", ["dn", "nric"], null); withIds(d, [["Ann", "S1234567D"], ["Bo", "S0000001I"]]); });
    const token = one.searchParams.get("draft");
    const section = readRepeatSections(await db.formField.findMany({ where: { formId: made.formId }, orderBy: { position: "asc" } }))[0]!;
    const stamp = idStamp(section, (await draftOf(token)).answers as Record<string, unknown>);
    // Another tab adds a third person (blank), then this old page, which shows two, removes Ann.
    await post("entries", made.publicId, (d) => { page(d, "", ["dn", "nric"], token); withIds(d, [["Ann", ""], ["Bo", ""]]); d.set("idstamp:dirs", stamp); d.set("entry", "add:dirs"); });
    await post("entries", made.publicId, (d) => { page(d, "", ["dn", "nric"], token); withIds(d, [["Ann", ""], ["Bo", ""]]); d.set("idstamp:dirs", stamp); d.set("entry", "remove:dirs:0"); });
    const saved = (await draftOf(token)).answers as { dn?: string[] };
    const ids = await idOf(token);
    expect(saved.dn?.[0]).toBe("Bo");
    expect(ids[0]).toBe("S0000001I");
    expect(ids).not.toContain("S1234567D");
  });

  it("6: Remove from an out-of-date page asks another page's person choice again instead of pointing at the wrong person", async () => {
    const rows: Row[] = [start("dirs"), { key: "dn" }, { key: "nric" }, end("dirs_end"), { key: "p2", type: "PAGE_BREAK", label: "Signer" }, { key: "who", type: "DROPDOWN", validation: { optionsFromRepeatFieldKey: "dn" } }];
    const made = await makeForm("rev3-stale-remove-choice", rows);
    const one = await post("step", made.publicId, (d) => { page(d, "", ["dn", "nric"], null); withIds(d, [["Ann", "S1234567D"], ["Bo", "S0000001I"], ["Cy", "S0000002G"]]); });
    const token = one.searchParams.get("draft");
    await post("step", made.publicId, (d) => { page(d, "p2", ["who"], token, "back"); d.set("answer:who", "new-person:2"); });
    const section = readRepeatSections(await db.formField.findMany({ where: { formId: made.formId }, orderBy: { position: "asc" } }))[0]!;
    const stamp = idStamp(section, (await draftOf(token)).answers as Record<string, unknown>);
    const three = [["Ann", ""], ["Bo", ""], ["Cy", ""]] as [string, string][];
    await post("entries", made.publicId, (d) => { page(d, "", ["dn", "nric"], token); withIds(d, three); d.set("idstamp:dirs", stamp); d.set("entry", "remove:dirs:0"); });
    // The first tab, still on three people, removes Cy (the chosen signer was Cy, now second in the draft).
    await post("entries", made.publicId, (d) => { page(d, "", ["dn", "nric"], token); withIds(d, [["Ann", ""], ["Bo", ""], ["Cy", ""]]); d.set("idstamp:dirs", stamp); d.set("entry", "remove:dirs:2"); });
    expect((await draftOf(token)).answers).toMatchObject({ who: "" });
  });
});
