import "./load-test-env";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomBytes } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { decryptIdNumber } from "@/lib/crypto/id-number/decrypt-id-number";
import { loadFormPageState } from "@/app/(public)/f/[publicId]/_lib/load-form-page-state";
import { POST as entriesPost } from "@/app/(public)/f/[publicId]/entries/route";
import { POST as saveDraftPost } from "@/app/(public)/f/[publicId]/save-draft/route";
import { POST as submitPost } from "@/app/(public)/f/[publicId]/submit/route";
import { answerDisplay } from "@/app/(staff)/documents/forms/_lib/answer-display";
import { buildRepeatEntries } from "@/server/forms/repeat/build-repeat-entries";
import { readRepeatSections } from "@/server/forms/repeat/read-repeat-sections";
import { createTestWorkspace } from "./helpers/create-test-workspace";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { socketIpHeaders } from "./helpers/socket-ip-headers";

let storageDir: string;
const workspaces: string[] = [];

beforeAll(async () => {
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-repeat-"));
  process.env.STORAGE_PATH = storageDir;
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  process.env.APP_PUBLIC_URL = "https://forms.example.test";
});

afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
  await rm(storageDir, { recursive: true, force: true });
});

const ipFor = () => "203.0.113." + (1 + Math.floor(Math.random() * 250));
const params = (publicId: string) => ({ params: Promise.resolve({ publicId }) });

function formPost(path: string, pairs: [string, string][]): Request {
  const body = new URLSearchParams(pairs).toString();
  return new Request("http://forms.test" + path, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded", "content-length": String(Buffer.byteLength(body)), ...socketIpHeaders(ipFor()) },
    body,
  });
}

// A published form with a "Directors" section (fewest 1, most 3, "Director", "Add a director", shares total to 100), a name check
// that must be filled in, a role, an ID number, shares, a class that only applies to a Corporate role, and a top-level dropdown
// whose choices are the names in the section.
async function sectionForm(label: string) {
  const { workspaceId } = await createTestWorkspace(db, label);
  workspaces.push(workspaceId);
  const form = await db.form.create({
    data: { workspaceId, title: "Made-up share register", slug: "repeat-" + randomBytes(4).toString("hex"), publicId: "rp-" + randomBytes(6).toString("hex"), status: "PUBLISHED" },
  });
  const rows: { key: string; type: "SHORT_TEXT" | "DROPDOWN" | "PAGE_BREAK"; label: string; inputType?: string; isRequired?: boolean; options?: unknown; validation?: unknown; condition?: unknown }[] = [
    {
      key: "dirs",
      type: "PAGE_BREAK",
      label: "Directors",
      inputType: "repeat_start",
      validation: { repeatMinItems: 1, repeatMaxItems: 3, repeatItemLabel: "Director", repeatAddLabel: "Add a director", repeatTotalFieldKey: "shares", repeatTotalLabel: "Shares", repeatTotalSuffix: "%", repeatTotalTarget: 100, repeatCompactCards: true },
    },
    { key: "name", type: "SHORT_TEXT", label: "Full name", isRequired: true },
    { key: "role", type: "DROPDOWN", label: "Role", options: { choices: ["Individual", "Corporate"], mapTo: null, presetId: null } },
    { key: "nric", type: "SHORT_TEXT", label: "NRIC or FIN number" },
    { key: "shares", type: "SHORT_TEXT", label: "Shares" },
    { key: "company_reg", type: "SHORT_TEXT", label: "Company registration", condition: { fieldKey: "role", equals: "Corporate" } },
    { key: "dirs_end", type: "PAGE_BREAK", label: "End", inputType: "repeat_end" },
    {
      key: "signer",
      type: "DROPDOWN",
      label: "Who signs",
      options: { choices: [], mapTo: null, presetId: null },
      validation: { optionsFromRepeatFieldKey: "name" },
    },
  ];
  let position = 0;
  for (const row of rows) {
    position += 1;
    await db.formField.create({
      data: {
        workspaceId,
        formId: form.id,
        type: row.type,
        key: row.key,
        label: row.label,
        inputType: row.inputType ?? null,
        isRequired: row.isRequired ?? false,
        position,
        options: (row.options ?? {}) as object,
        validation: (row.validation ?? {}) as object,
        condition: (row.condition ?? undefined) as object | undefined,
      },
    });
  }
  return { workspaceId, form };
}

// The page's own post: the count, then each entry's controls as the browser would send them.
function entryPairs(entries: { name?: string; role?: string; nric?: string; shares?: string; company_reg?: string }[], more: [string, string][] = []): [string, string][] {
  const pairs: [string, string][] = [["repeat:dirs", String(entries.length)]];
  entries.forEach((entry, index) => {
    for (const [key, value] of Object.entries(entry)) pairs.push(["answer:" + key + "#" + index, value]);
  });
  return [...pairs, ...more];
}

const locationOf = (res: Response) => new URL(res.headers.get("location") ?? "", "http://forms.test");

async function draftAnswers(token: string) {
  const { hashFormToken } = await import("@/server/forms/hash-form-token");
  const row = await db.formDraft.findFirstOrThrow({ where: { draftTokenHash: hashFormToken(token) } });
  return row.answers as Record<string, unknown>;
}

// Saves a draft with one ID number per person and gives the stamp the page would carry for it.
async function draftWithIds(form: { id: string; publicId: string }, ids: string[]) {
  const saved = await saveDraftPost(formPost("/f/" + form.publicId + "/save-draft", entryPairs(ids.map((nric, index) => ({ name: "P" + index, nric })))), params(form.publicId));
  const token = locationOf(saved).searchParams.get("draft") ?? "";
  return { token, stamp: await stampFor(form, token) };
}

// The stamp of the saved IDs of the draft behind a token (idstamp:dirs), as the page draws it.
async function stampFor(form: { id: string }, token: string) {
  const { idStamp } = await import("@/server/forms/repeat/id-stamp");
  const rows = await db.formField.findMany({ where: { formId: form.id }, orderBy: { position: "asc" } });
  return idStamp(readRepeatSections(rows)[0]!, await draftAnswers(token));
}

describe("repeating sections: add and remove by post", () => {
  it("adds an entry, keeps what was typed, and comes back to the new entry with the entries notice", async () => {
    const { workspaceId, form } = await sectionForm("repeat-add");
    const res = await entriesPost(formPost("/f/" + form.publicId + "/entries", [...entryPairs([{ name: "Ann", shares: "60" }]), ["entry", "add:dirs"]]), params(form.publicId));
    expect(res.status).toBe(303);
    const to = locationOf(res);
    expect(to.searchParams.get("msg")).toBe("entries");
    expect(to.hash).toBe("#pf-rep-dirs-1");
    const token = to.searchParams.get("draft") ?? "";
    const stored = await draftAnswers(token);
    expect(stored.name).toEqual(["Ann", ""]);
    expect(stored.shares).toEqual(["60", ""]);

    const page = await loadFormPageState({ workspaceId, formId: form.id, draft: token, link: null, done: false, msg: "entries" });
    if (page.kind !== "form") throw new Error("expected the form");
    expect(page.form.answers.name).toEqual(["Ann", ""]);
    expect(page.form.notice).toBe("entries");
  });

  it("does not add past the most, remove below the fewest, and keeps the order when it removes the middle one", async () => {
    const { form } = await sectionForm("repeat-limits");
    const three = entryPairs([{ name: "Ann" }, { name: "Bo" }, { name: "Cy" }]);
    const full = await entriesPost(formPost("/f/" + form.publicId + "/entries", [...three, ["entry", "add:dirs"]]), params(form.publicId));
    // Past the most nothing is added, but what was typed is kept and the person is told so.
    expect(locationOf(full).searchParams.get("msg")).toBe("entries");
    expect((await draftAnswers(locationOf(full).searchParams.get("draft") ?? "")).name).toEqual(["Ann", "Bo", "Cy"]);

    const middle = await entriesPost(formPost("/f/" + form.publicId + "/entries", [...three, ["entry", "remove:dirs:1"]]), params(form.publicId));
    const token = locationOf(middle).searchParams.get("draft") ?? "";
    expect((await draftAnswers(token)).name).toEqual(["Ann", "Cy"]);

    const one = entryPairs([{ name: "Ann" }], [["draft", token]]);
    const atMin = await entriesPost(formPost("/f/" + form.publicId + "/entries", [...one, ["entry", "remove:dirs:0"]]), params(form.publicId));
    expect(locationOf(atMin).searchParams.get("msg")).toBe("entries");
    expect((await draftAnswers(locationOf(atMin).searchParams.get("draft") ?? token)).name).toEqual(["Ann"]);
  });

  it("keeps what was typed on add and remove when the form does not offer saving to finish later", async () => {
    const { form } = await sectionForm("repeat-no-save-later");
    await db.form.update({ where: { id: form.id }, data: { settings: { saveAndContinue: false } } });
    const added = await entriesPost(formPost("/f/" + form.publicId + "/entries", [...entryPairs([{ name: "Ann" }]), ["entry", "add:dirs"]]), params(form.publicId));
    expect(added.status).toBe(303);
    expect(locationOf(added).searchParams.get("msg")).toBe("entries");
    const token = locationOf(added).searchParams.get("draft") ?? "";
    expect((await draftAnswers(token)).name).toEqual(["Ann", ""]);
    const removed = await entriesPost(formPost("/f/" + form.publicId + "/entries", [...entryPairs([{ name: "Ann" }, { name: "Bo" }], [["draft", token]]), ["entry", "remove:dirs:1"]]), params(form.publicId));
    expect(locationOf(removed).searchParams.get("msg")).toBe("entries");
    expect((await draftAnswers(locationOf(removed).searchParams.get("draft") ?? token)).name).toEqual(["Ann"]);
  });

  it("gives N+1 once when the same add is posted twice (a double click)", async () => {
    const { form } = await sectionForm("repeat-double");
    const post = () => entriesPost(formPost("/f/" + form.publicId + "/entries", [...entryPairs([{ name: "Ann" }]), ["entry", "add:dirs"]]), params(form.publicId));
    const first = await post();
    const second = await post();
    const tokens = [locationOf(first).searchParams.get("draft") ?? "", locationOf(second).searchParams.get("draft") ?? ""];
    for (const token of tokens) expect((await draftAnswers(token)).name).toEqual(["Ann", ""]);
  });
});

describe("repeating sections: submit and read back", () => {
  it("stores one list per question with a slot per entry, and reads it back as Director 1 and Director 2", async () => {
    const { form } = await sectionForm("repeat-submit");
    const res = await submitPost(
      formPost("/f/" + form.publicId + "/submit", [
        ...entryPairs([
          { name: "Ann", role: "Individual", shares: "60.5" },
          { name: "Bo", role: "Corporate", shares: "39.5", company_reg: "REG-1" },
        ]),
        ["answer:signer", "new-person:0"],
      ]),
      params(form.publicId),
    );
    expect(locationOf(res).searchParams.get("done")).toBe("1");
    const submission = await db.formSubmission.findFirstOrThrow({ where: { formId: form.id } });
    const answers = submission.answers as Record<string, unknown>;
    expect(answers.name).toEqual(["Ann", "Bo"]);
    expect(answers.role).toEqual(["Individual", "Corporate"]);
    expect(answers.shares).toEqual(["60.5", "39.5"]);
    expect(answers.company_reg).toEqual(["", "REG-1"]);
    expect(answers.signer).toBe("new-person:0");

    const fields = await db.formField.findMany({ where: { formId: form.id }, orderBy: { position: "asc" } });
    const section = readRepeatSections(fields)[0]!;
    const cards = buildRepeatEntries(section, fields, answers);
    expect(cards.entries.map((card) => card.title)).toEqual(["Director 1", "Director 2"]);
    expect(cards.entries[1]!.rows.map((row) => row.value)).toContain("Bo");
  });

  it("marks only the entry whose required question is blank, and keeps every entry on the page", async () => {
    const { workspaceId, form } = await sectionForm("repeat-required");
    const res = await submitPost(formPost("/f/" + form.publicId + "/submit", entryPairs([{ name: "Ann" }, { name: "" }])), params(form.publicId));
    const to = locationOf(res);
    expect(to.searchParams.get("msg")).toBe("invalid");
    const page = await loadFormPageState({ workspaceId, formId: form.id, draft: to.searchParams.get("draft"), link: null, done: false, msg: "invalid" });
    if (page.kind !== "form") throw new Error("expected the form");
    expect(Object.keys(page.form.fieldErrors)).toEqual(["name#1"]);
    expect(page.form.answers.name).toEqual(["Ann", ""]);
    expect(await db.formSubmission.count({ where: { formId: form.id } })).toBe(0);
  });

  it("refuses more entries than the most and fewer than the fewest, and never stores a fourth entry", async () => {
    const { form } = await sectionForm("repeat-count");
    const four = await submitPost(formPost("/f/" + form.publicId + "/submit", entryPairs([{ name: "A" }, { name: "B" }, { name: "C" }, { name: "D" }])), params(form.publicId));
    expect(locationOf(four).searchParams.get("msg")).toBe("invalid");
    const none = await submitPost(formPost("/f/" + form.publicId + "/submit", [["repeat:dirs", "0"]]), params(form.publicId));
    expect(locationOf(none).searchParams.get("msg")).toBe("invalid");
    expect(await db.formSubmission.count({ where: { formId: form.id } })).toBe(0);
  });

  it("drops the answer of a question an entry's own rule hides, and keeps the other entry's", async () => {
    const { form } = await sectionForm("repeat-rule");
    await submitPost(
      formPost("/f/" + form.publicId + "/submit", entryPairs([
        { name: "Ann", role: "Individual", company_reg: "SHOULD-BE-DROPPED" },
        { name: "Bo", role: "Corporate", company_reg: "REG-2" },
      ])),
      params(form.publicId),
    );
    const answers = (await db.formSubmission.findFirstOrThrow({ where: { formId: form.id } })).answers as Record<string, unknown>;
    expect(answers.company_reg).toEqual(["", "REG-2"]);
  });

  it("accepts an id from the section's own names and refuses one that is not", async () => {
    const { form } = await sectionForm("repeat-dropdown");
    const bad = await submitPost(formPost("/f/" + form.publicId + "/submit", [...entryPairs([{ name: "Ann" }]), ["answer:signer", "new-person:7"]]), params(form.publicId));
    expect(locationOf(bad).searchParams.get("msg")).toBe("invalid");
    const good = await submitPost(formPost("/f/" + form.publicId + "/submit", [...entryPairs([{ name: "Ann" }]), ["answer:signer", "new-person:0"]]), params(form.publicId));
    expect(locationOf(good).searchParams.get("done")).toBe("1");
  });

  it("shows the person's name for a new person's choice after submit, though the ID question is never posted back", async () => {
    const { form } = await sectionForm("repeat-dropdown-name");
    const res = await submitPost(formPost("/f/" + form.publicId + "/submit", [...entryPairs([{ name: "Ann" }, { name: "Bo" }]), ["answer:signer", "new-person:1"]]), params(form.publicId));
    expect(locationOf(res).searchParams.get("done")).toBe("1");
    const answers = (await db.formSubmission.findFirstOrThrow({ where: { formId: form.id } })).answers as Record<string, unknown>;
    const fields = await db.formField.findMany({ where: { formId: form.id } });
    const signer = fields.find((field) => field.key === "signer")!;
    expect(answerDisplay(answers.signer, signer, fields, answers)).toBe("Bo");
  });
});

describe("repeating sections: imported answers and ID numbers", () => {
  it("reads an Oakcloud-shaped response (a null hole, a short list) without rewriting it", async () => {
    const { workspaceId, form } = await sectionForm("repeat-imported");
    const answers = { name: ["Ann", null, "Cy"], role: ["Individual", null], shares: ["50", null, "50"] };
    const row = await db.formSubmission.create({ data: { workspaceId, formId: form.id, answers, submittedAt: new Date() } });
    const fields = await db.formField.findMany({ where: { formId: form.id }, orderBy: { position: "asc" } });
    const cards = buildRepeatEntries(readRepeatSections(fields)[0]!, fields, row.answers as Record<string, unknown>);
    expect(cards.entries.map((card) => card.title)).toEqual(["Director 1", "Director 3"]);
    const after = await db.formSubmission.findFirstOrThrow({ where: { id: row.id } });
    expect(after.answers).toEqual(answers);
    expect(after.updatedAt).toEqual(row.updatedAt);
  });

  it("keeps each saved ID number in its own entry when an earlier entry is removed", async () => {
    const { form } = await sectionForm("repeat-ids");
    const ids = ["S1234567D", "S0000001I", "S0000002G"];
    const typed = entryPairs(ids.map((nric, index) => ({ name: "P" + index, nric })));
    const saved = await saveDraftPost(formPost("/f/" + form.publicId + "/save-draft", typed), params(form.publicId));
    const token = locationOf(saved).searchParams.get("draft") ?? "";
    // The page never shows an ID back, so every ID input arrives blank; the stored ones follow their entries.
    const blank = entryPairs([{ name: "P0" }, { name: "P1" }, { name: "P2" }], [["draft", token]]);
    const afterRemove = await entriesPost(formPost("/f/" + form.publicId + "/entries", [...blank, ["entry", "remove:dirs:1"]]), params(form.publicId));
    const stored = await draftAnswers(locationOf(afterRemove).searchParams.get("draft") ?? token);
    const slots = stored.nric as { encrypted?: string }[];
    expect(JSON.stringify(slots)).not.toContain("S1234567D");
    expect(slots.map((slot) => (slot.encrypted ? decryptIdNumber(slot.encrypted) : ""))).toEqual([ids[0], ids[2]]);
  });

  it("keeps each saved ID number with its person when the remove also meets a wrong plain answer", async () => {
    const { form } = await sectionForm("repeat-ids-invalid");
    const ids = ["S1234567D", "S0000001I", "S0000002G"];
    const saved = await saveDraftPost(formPost("/f/" + form.publicId + "/save-draft", entryPairs(ids.map((nric, index) => ({ name: "P" + index, nric })))), params(form.publicId));
    const token = locationOf(saved).searchParams.get("draft") ?? "";
    const blank = entryPairs([{ name: "P0" }, { name: "P1" }, { name: "P2" }], [["draft", token], ["answer:signer", "not-a-choice"]]);
    const res = await entriesPost(formPost("/f/" + form.publicId + "/entries", [...blank, ["entry", "remove:dirs:0"]]), params(form.publicId));
    const stored = await draftAnswers(locationOf(res).searchParams.get("draft") ?? token);
    expect(stored.name).toEqual(["P1", "P2"]);
    const slots = stored.nric as { encrypted?: string }[];
    expect(slots.map((slot) => (slot.encrypted ? decryptIdNumber(slot.encrypted) : ""))).toEqual([ids[1], ids[2]]);
  });

  it("never pairs an ID number with another person when the same remove is posted twice from one page", async () => {
    const { form } = await sectionForm("repeat-ids-twice");
    const ids = ["S1234567D", "S0000001I", "S0000002G"];
    const { token, stamp } = await draftWithIds(form, ids);
    const page = () => [...entryPairs([{ name: "P0" }, { name: "P1" }, { name: "P2" }], [["draft", token], ["idstamp:dirs", stamp]]), ["entry", "remove:dirs:0"] as [string, string]];
    const first = await entriesPost(formPost("/f/" + form.publicId + "/entries", page()), params(form.publicId));
    const afterFirst = await draftAnswers(locationOf(first).searchParams.get("draft") ?? token);
    expect((afterFirst.nric as { encrypted?: string }[]).map((slot) => decryptIdNumber(slot.encrypted ?? ""))).toEqual([ids[1], ids[2]]);
    const second = await entriesPost(formPost("/f/" + form.publicId + "/entries", page()), params(form.publicId));
    const afterSecond = await draftAnswers(locationOf(second).searchParams.get("draft") ?? token);
    // The stale page's stamp no longer matches: the saved IDs are asked again, never shifted onto the wrong person.
    const slots = afterSecond.nric as { encrypted?: string; cleared?: boolean }[];
    expect(slots.filter((slot) => slot && slot.encrypted)).toEqual([]);
    expect(slots.every((slot) => slot.cleared === true)).toBe(true);
  });

  it("asks for the IDs again when a save, an add or a submit comes from a page that is out of date (another tab removed a person)", async () => {
    const ids = ["S1234567D", "S0000001I", "S0000002G"];
    const people = [{ name: "P0" }, { name: "P1" }, { name: "P2" }];
    for (const kind of ["save", "add", "submit"] as const) {
      const { form } = await sectionForm("repeat-ids-stale-" + kind);
      const { token, stamp } = await draftWithIds(form, ids);
      // Tab 1 removes the first person: the draft now holds two.
      await entriesPost(formPost("/f/" + form.publicId + "/entries", [...entryPairs(people, [["draft", token], ["idstamp:dirs", stamp]]), ["entry", "remove:dirs:0"]]), params(form.publicId));
      // Tab 2 still shows three people with blank ID boxes.
      const stale = entryPairs(people, [["draft", token], ["idstamp:dirs", stamp], ["answer:signer", ""]]);
      const path = kind === "save" ? "save-draft" : kind === "add" ? "entries" : "submit";
      const res = await (kind === "save" ? saveDraftPost : kind === "add" ? entriesPost : submitPost)(formPost("/f/" + form.publicId + "/" + path, kind === "add" ? [...stale, ["entry", "add:dirs"]] : stale), params(form.publicId));
      expect(locationOf(res).searchParams.get("done")).toBeNull();
      const stored = await draftAnswers(token);
      const slots = (stored.nric ?? []) as { encrypted?: string }[];
      expect(slots.filter((slot) => slot && slot.encrypted)).toEqual([]);
      expect(await db.formSubmission.count({ where: { formId: form.id } })).toBe(0);
    }
  });

  it("asks for the IDs again after one remove and one add in another tab, though the count is the same again", async () => {
    const { form } = await sectionForm("repeat-ids-remove-add");
    const ids = ["S1234567D", "S0000001I", "S0000002G"];
    const people = [{ name: "P0" }, { name: "P1" }, { name: "P2" }];
    const { token, stamp } = await draftWithIds(form, ids);
    await entriesPost(formPost("/f/" + form.publicId + "/entries", [...entryPairs(people, [["draft", token], ["idstamp:dirs", stamp]]), ["entry", "remove:dirs:0"]]), params(form.publicId));
    const mid = await stampFor(form, token);
    await entriesPost(formPost("/f/" + form.publicId + "/entries", [...entryPairs([{ name: "P1" }, { name: "P2" }], [["draft", token], ["idstamp:dirs", mid]]), ["entry", "add:dirs"]]), params(form.publicId));
    const res = await saveDraftPost(formPost("/f/" + form.publicId + "/save-draft", entryPairs(people, [["draft", token], ["idstamp:dirs", stamp]])), params(form.publicId));
    expect(res.status).toBe(303);
    const slots = ((await draftAnswers(token)).nric ?? []) as { encrypted?: string }[];
    expect(slots.filter((slot) => slot && slot.encrypted)).toEqual([]);
  });

  it("asks again for every person the old page showed, and refuses a submit, when the other tab removed the only saved ID", async () => {
    const { form } = await sectionForm("repeat-ids-only-one");
    const saved = await saveDraftPost(formPost("/f/" + form.publicId + "/save-draft", entryPairs([{ name: "P0", nric: "S1234567D" }, { name: "P1" }, { name: "P2" }])), params(form.publicId));
    const token = locationOf(saved).searchParams.get("draft") ?? "";
    const stamp = await stampFor(form, token);
    const people = [{ name: "P0" }, { name: "P1" }, { name: "P2" }];
    // Another tab removes the person who holds the only saved ID: the draft now holds no ID, so its stamp is empty.
    await entriesPost(formPost("/f/" + form.publicId + "/entries", [...entryPairs(people, [["draft", token], ["idstamp:dirs", stamp]]), ["entry", "remove:dirs:0"]]), params(form.publicId));
    const res = await submitPost(formPost("/f/" + form.publicId + "/submit", entryPairs(people, [["draft", token], ["idstamp:dirs", stamp]])), params(form.publicId));
    expect(locationOf(res).searchParams.get("done")).toBeNull();
    expect(await db.formSubmission.count({ where: { formId: form.id } })).toBe(0);
    const slots = (await draftAnswers(token)).nric as { cleared?: boolean }[];
    expect(slots).toHaveLength(3);
    expect(slots.every((slot) => slot.cleared === true)).toBe(true);
  });

  it("does not ask for the IDs again when Add is posted twice from one page", async () => {
    const { form } = await sectionForm("repeat-ids-double-add");
    const ids = ["S1234567D", "S0000001I"];
    const { token, stamp } = await draftWithIds(form, ids);
    const add = () => entriesPost(formPost("/f/" + form.publicId + "/entries", [...entryPairs([{ name: "P0" }, { name: "P1" }], [["draft", token], ["idstamp:dirs", stamp]]), ["entry", "add:dirs"]]), params(form.publicId));
    await add();
    await add();
    const slots = (await draftAnswers(token)).nric as { encrypted?: string }[];
    expect(slots.slice(0, 2).map((slot) => decryptIdNumber(slot.encrypted ?? ""))).toEqual(ids);
  });

  it("still carries the saved IDs when the page is current (the stamp matches), on save and on submit", async () => {
    const { form } = await sectionForm("repeat-ids-current");
    const ids = ["S1234567D", "S0000001I"];
    const { token, stamp } = await draftWithIds(form, ids);
    await saveDraftPost(formPost("/f/" + form.publicId + "/save-draft", entryPairs([{ name: "P0" }, { name: "P1" }], [["draft", token], ["idstamp:dirs", stamp]])), params(form.publicId));
    const slots = (await draftAnswers(token)).nric as { encrypted?: string }[];
    expect(slots.map((slot) => decryptIdNumber(slot.encrypted ?? ""))).toEqual(ids);
    const res = await submitPost(formPost("/f/" + form.publicId + "/submit", entryPairs([{ name: "P0" }, { name: "P1" }], [["draft", token], ["idstamp:dirs", stamp]])), params(form.publicId));
    expect(locationOf(res).searchParams.get("done")).toBe("1");
  });

  it("keeps every saved ID number when the response is submitted with the ID boxes left blank", async () => {
    const { form } = await sectionForm("repeat-ids-submit");
    const ids = ["S1234567D", "S0000001I"];
    const saved = await saveDraftPost(formPost("/f/" + form.publicId + "/save-draft", entryPairs(ids.map((nric, index) => ({ name: "P" + index, nric })))), params(form.publicId));
    const token = locationOf(saved).searchParams.get("draft") ?? "";
    const res = await submitPost(formPost("/f/" + form.publicId + "/submit", entryPairs([{ name: "P0" }, { name: "P1" }], [["draft", token]])), params(form.publicId));
    expect(locationOf(res).searchParams.get("done")).toBe("1");
    const stored = (await db.formSubmission.findFirstOrThrow({ where: { formId: form.id } })).answers as Record<string, unknown>;
    const slots = stored.nric as { encrypted?: string }[];
    expect(JSON.stringify(slots)).not.toContain("S1234567D");
    expect(slots.map((slot) => decryptIdNumber(slot.encrypted ?? ""))).toEqual(ids);
  });
});
