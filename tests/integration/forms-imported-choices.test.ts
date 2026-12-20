import "./load-test-env";
import { randomBytes } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { ToastContext } from "@/components/ui/ToastContext";
import type { PermissionAction } from "@/generated/prisma/client";
import type { FormFieldType } from "@/generated/prisma/enums";
import { db } from "@/lib/db/client";
import type { Ctx } from "@/lib/ctx/types";
import { createForm } from "@/server/forms/create-form";
import { renderResponsePdf } from "@/server/forms/render-response-pdf";
import { saveFormField } from "@/server/forms/save-form-field";
import { setFieldMapping } from "@/server/forms/set-field-mapping";
import { setFieldOptionPreset } from "@/server/forms/set-field-option-preset";
import { loadFormPreview } from "@/app/(staff)/preview/_lib/load-form-preview";
import { loadFormPageState } from "@/app/(public)/f/[publicId]/_lib/load-form-page-state";
import { POST as saveDraftPost } from "@/app/(public)/f/[publicId]/save-draft/route";
import { POST as submitPost } from "@/app/(public)/f/[publicId]/submit/route";
import { toEditableField } from "@/app/(staff)/documents/forms/[id]/builder/_lib/to-editable-field";
import { ResponseAnswersCard } from "@/app/(staff)/documents/forms/[id]/responses/[rid]/_components/ResponseAnswersCard";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";
import { socketIpHeaders } from "./helpers/socket-ip-headers";

// The PDF is checked by its page source, so no browser is started.
const pdfPages = vi.hoisted(() => [] as string[]);
vi.mock("@/lib/pdf/html-to-pdf", () => ({
  htmlToPdf: async ({ html }: { html: string }) => {
    pdfPages.push(html);
    return Buffer.from("pdf");
  },
}));

const GRANTS: [string, PermissionAction][] = [
  ["forms", "READ"],
  ["forms", "CREATE"],
  ["forms", "UPDATE"],
];

let storageDir: string;
let workspaceId: string;
let ctx: Ctx;

beforeAll(async () => {
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-imported-choices-"));
  process.env.STORAGE_PATH = storageDir;
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  process.env.APP_PUBLIC_URL = "https://forms.example.test";
  const ws = await makeWorkspace("forms-imported-choices");
  const role = await makeRole(ws.id, GRANTS);
  const user = await makeUser({ name: "Mei Ling Tan" });
  await makeMembership(user.id, ws.id, role.id);
  workspaceId = ws.id;
  ctx = personCtx(user.id, ws.id, role.id);
});

afterAll(async () => {
  await deleteTestWorkspace(db, workspaceId);
  await rm(storageDir, { recursive: true, force: true });
});

interface Row {
  key: string;
  type: FormFieldType;
  label: string;
  isRequired?: boolean;
  inputType?: string;
  validation?: unknown;
  condition?: unknown;
  options: unknown[];
}

// A made-up form, questions in the order given, with the rows as the database holds them. Not published unless asked.
async function makeForm(title: string, rows: Row[], publish = false) {
  const form = await createForm(ctx, { title });
  const publicId = "hl-" + randomBytes(6).toString("hex");
  await db.form.update({
    where: { id: form.id },
    data: { publicId, slug: "harbourline-" + randomBytes(4).toString("hex"), status: publish ? "PUBLISHED" : "DRAFT" },
  });
  const ids = new Map<string, string>();
  for (const [index, row] of rows.entries()) {
    const created = await db.formField.create({
      data: {
        workspaceId,
        formId: form.id,
        type: row.type,
        key: row.key,
        label: row.label,
        isRequired: row.isRequired ?? false,
        position: index + 1,
        inputType: row.inputType ?? null,
        options: row.options as never,
        ...(row.condition === undefined ? {} : { condition: row.condition as never }),
        ...(row.validation === undefined ? {} : { validation: row.validation as never }),
      },
    });
    ids.set(row.key, created.id);
  }
  return { formId: form.id, publicId, ids };
}

// A plain urlencoded post, as the browser sends a form without files.
function formPost(path: string, pairs: [string, string][], ip: string): Request {
  const body = new URLSearchParams(pairs).toString();
  return new Request("http://forms.test" + path, {
    method: "POST",
    headers: {
      "content-type": "application/x-www-form-urlencoded",
      "content-length": String(Buffer.byteLength(body)),
      ...socketIpHeaders(ip),
    },
    body,
  });
}

const ipFor = () => "203.0.113." + (1 + Math.floor(Math.random() * 250));
const params = (publicId: string) => ({ params: Promise.resolve({ publicId }) });
const submit = (publicId: string, pairs: [string, string][]) => submitPost(formPost("/f/" + publicId + "/submit", pairs, ipFor()), params(publicId));
const saveDraft = (publicId: string, pairs: [string, string][]) =>
  saveDraftPost(formPost("/f/" + publicId + "/save-draft", pairs, ipFor()), params(publicId));
const locationOf = (res: Response) => new URL(res.headers.get("location") ?? "", "http://forms.test").searchParams;
const submissionCount = (formId: string) => db.formSubmission.count({ where: { formId } });

const DECLARE_OPTIONS = [
  { label: "I confirm the details are correct", value: "Yes" },
  { label: "I do not confirm", value: "No" },
];
const DECLARE: Row = { key: "declare", type: "SINGLE_CHOICE", label: "Declaration", isRequired: true, options: DECLARE_OPTIONS };
const MARKET: Row = {
  key: "market",
  type: "DROPDOWN",
  label: "Market",
  options: [
    { label: "Main board", value: "MB", defaultSelected: true },
    { label: "Catalist", value: "CT" },
  ],
};
const MATTERS: Row = {
  key: "matters",
  type: "MULTIPLE_CHOICE",
  label: "Matters",
  isRequired: true,
  options: [
    { label: "Adopt the statements", value: "adopt", requiredSelected: true, defaultSelected: true },
    { label: "Declare a dividend", value: "dividend" },
  ],
};
const EMPTY: Row = { key: "empty", type: "DROPDOWN", label: "Empty choice", isRequired: true, options: [] };
const FAQ: Row = {
  key: "faq",
  type: "PARAGRAPH",
  label: "Questions",
  inputType: "info_faq",
  options: [{ label: "When is the meeting?", value: "q1", bodyHtml: "<p>Within six months.</p>" }],
};
const IMPORTED_ROWS = [DECLARE, MARKET, MATTERS, EMPTY, FAQ];

describe("a published form with imported choices", () => {
  it("shows the stored choices, preselects the defaults, and treats an empty dropdown as optional", async () => {
    const made = await makeForm("Harbourline choices page", IMPORTED_ROWS, true);
    const page = await loadFormPageState({ workspaceId, formId: made.formId, draft: null, link: null, done: false, msg: null });
    if (page.kind !== "form") throw new Error("expected the form");
    const fields = new Map(page.form.fields.map((field) => [field.key, field]));
    expect(fields.get("declare")?.options).toMatchObject([
      { value: "Yes", label: "I confirm the details are correct" },
      { value: "No", label: "I do not confirm" },
    ]);
    expect(fields.get("market")?.options).toMatchObject([
      { value: "MB", label: "Main board", defaultSelected: true },
      { value: "CT", label: "Catalist" },
    ]);
    expect(fields.get("matters")?.options).toMatchObject([
      { value: "adopt", label: "Adopt the statements", requiredSelected: true },
      { value: "dividend", label: "Declare a dividend" },
    ]);
    expect(page.form.answers).toEqual({ market: "MB", matters: ["adopt"] });
    expect(fields.get("empty")?.isRequired).toBe(false);
    expect(fields.get("faq")?.faq?.items).toHaveLength(1);
    expect(fields.get("faq")?.options).toEqual([]);
  });

  it("accepts a client's answer to an imported required choice question and stores the stored values", async () => {
    const made = await makeForm("Harbourline choices submit", IMPORTED_ROWS, true);
    const res = await submit(made.publicId, [
      ["answer:declare", "Yes"],
      ["answer:market", "CT"],
    ]);
    expect(locationOf(res).get("done")).toBe("1");
    const row = await db.formSubmission.findFirstOrThrow({ where: { formId: made.formId } });
    expect(row.answers).toEqual({ declare: "Yes", market: "CT", matters: ["adopt"] });
  });

  it("shows the choice wording in the response view and the response PDF", async () => {
    const made = await makeForm("Harbourline choices response", IMPORTED_ROWS, true);
    await submit(made.publicId, [
      ["answer:declare", "Yes"],
      ["answer:market", "CT"],
    ]);
    const submission = await db.formSubmission.findFirstOrThrow({ where: { formId: made.formId } });
    const fields = await db.formField.findMany({ where: { formId: made.formId }, orderBy: { position: "asc" } });
    const html = renderToStaticMarkup(createElement(ToastContext.Provider, { value: { toast: () => undefined } }, createElement(ResponseAnswersCard, { fields, answers: submission.answers as Record<string, unknown> })));
    expect(html).toContain("I confirm the details are correct");
    expect(html).toContain("Catalist");
    expect(html).toContain("Adopt the statements");

    await renderResponsePdf(ctx, { formId: made.formId, submissionId: submission.id });
    const page = pdfPages.at(-1) ?? "";
    expect(page).toContain("I confirm the details are correct");
    expect(page).toContain("Catalist");
    expect(page).toContain("Adopt the statements");
  });

  it("refuses an answer that is not one of the imported choices", async () => {
    const made = await makeForm("Harbourline choices refusal", IMPORTED_ROWS, true);
    const res = await submit(made.publicId, [["answer:declare", "Maybe"]]);
    expect(locationOf(res).get("done")).toBeNull();
    expect(await submissionCount(made.formId)).toBe(0);
  });

  it("saves a draft with the posted choice and does not replace a blank dropdown with its default", async () => {
    const made = await makeForm("Harbourline choices draft", IMPORTED_ROWS, true);
    const saved = await saveDraft(made.publicId, [
      ["answer:declare", "No"],
      ["answer:market", ""],
    ]);
    expect(saved.status).toBe(303);
    const token = locationOf(saved).get("draft");
    const page = await loadFormPageState({ workspaceId, formId: made.formId, draft: token, link: null, done: false, msg: null });
    if (page.kind !== "form") throw new Error("expected the form");
    expect(page.form.answers.declare).toBe("No");
    expect(page.form.answers.market ?? "").not.toBe("MB");
  });
});

describe("the staff preview and a failed submit", () => {
  it("shows the staff preview the same choices and preselections as the client form", async () => {
    const made = await makeForm("Harbourline choices preview", IMPORTED_ROWS);
    const preview = await loadFormPreview(ctx, made.formId);
    expect(preview.form.fields.find((field) => field.key === "declare")?.options.map((option) => option.label)).toEqual(DECLARE_OPTIONS.map((option) => option.label));
    expect(preview.form.answers).toEqual({ market: "MB", matters: ["adopt"] });
  });

  it("keeps a posted choice, as stored, in the draft when another question stops the submit", async () => {
    const made = await makeForm("Harbourline choices padded", [DECLARE, { key: "board", type: "DROPDOWN", label: "Board", options: [{ label: "Main board", value: " MB " }] }], true);
    const res = await submit(made.publicId, [["answer:board", "MB"]]);
    const token = locationOf(res).get("draft");
    const page = await loadFormPageState({ workspaceId, formId: made.formId, draft: token, link: null, done: false, msg: null });
    if (page.kind !== "form") throw new Error("expected the form");
    expect(page.form.answers.board).toBe(" MB ");
  });
});

describe("a locked choice on a question that a rule hides", () => {
  it("is not stored by a submit or a saved draft, because the client never saw the question", async () => {
    const rule = { logic: "and", rules: [{ fieldKey: "declare", operator: "equals", value: "No" }] };
    const made = await makeForm("Harbourline choices hidden", [DECLARE, { ...MATTERS, condition: rule }], true);
    const draft = await saveDraft(made.publicId, [["answer:declare", "Yes"]]);
    const saved = await db.formDraft.findFirstOrThrow({ where: { formId: made.formId } });
    expect(draft.status).toBe(303);
    expect(saved.answers).not.toHaveProperty("matters");
    const res = await submit(made.publicId, [["answer:declare", "Yes"]]);
    expect(locationOf(res).get("done")).toBe("1");
    const row = await db.formSubmission.findFirstOrThrow({ where: { formId: made.formId } });
    expect(row.answers).toEqual({ declare: "Yes" });
  });
});

describe("builder saves of imported choices", () => {
  it("keeps the imported choices unchanged when the question is saved without editing them", async () => {
    const made = await makeForm("Harbourline choices keep", [DECLARE]);
    const fieldId = made.ids.get("declare") ?? "";
    await saveFormField(ctx, { formId: made.formId, fieldId, label: "Declaration", isRequired: true, choices: ["I confirm the details are correct", "I do not confirm"] });
    expect((await db.formField.findUniqueOrThrow({ where: { id: fieldId } })).options).toEqual(DECLARE_OPTIONS);
  });

  it("keeps the two imported choices and adds a third typed line as a new choice", async () => {
    const made = await makeForm("Harbourline choices add", [DECLARE]);
    const fieldId = made.ids.get("declare") ?? "";
    await saveFormField(ctx, {
      formId: made.formId,
      fieldId,
      label: "Declaration",
      isRequired: true,
      choices: ["I confirm the details are correct", "I do not confirm", "Not sure"],
    });
    const options = (await db.formField.findUniqueOrThrow({ where: { id: fieldId } })).options as unknown[];
    expect(options.slice(0, 2)).toEqual(DECLARE_OPTIONS);
    expect(options[2]).toEqual({ label: "Not sure", value: "Not sure" });
  });

  it("keeps the required flag when the only choice of a multiple choice is reworded", async () => {
    const made = await makeForm("Harbourline choices one", [
      { key: "ack", type: "MULTIPLE_CHOICE", label: "Acknowledgement", isRequired: true, options: [{ label: "I have read the notice", value: "read", requiredSelected: true }] },
    ]);
    const fieldId = made.ids.get("ack") ?? "";
    await saveFormField(ctx, { formId: made.formId, fieldId, label: "Acknowledgement", isRequired: true, choices: ["I have read the notice in full"] });
    const options = (await db.formField.findUniqueOrThrow({ where: { id: fieldId } })).options as unknown[];
    expect(options).toHaveLength(1);
    expect(options[0]).toEqual({ label: "I have read the notice in full", value: "read", requiredSelected: true });
  });

  it("keeps the value of a reworded choice, so earlier answers and the rules that use it still match", async () => {
    const why: Row = { key: "why", type: "SHORT_TEXT", label: "Why not", options: [], condition: { logic: "and", rules: [{ fieldKey: "declare", operator: "equals", value: "No" }] } };
    const made = await makeForm("Harbourline choices reword", [DECLARE, why], true);
    const post: [string, string][] = [["answer:declare", "No"], ["answer:why", "Details changed"]];
    await submit(made.publicId, post);
    const earlier = await db.formSubmission.findFirstOrThrow({ where: { formId: made.formId } });
    await saveFormField(ctx, {
      formId: made.formId,
      fieldId: made.ids.get("declare") ?? "",
      label: "Declaration",
      isRequired: true,
      choices: ["I confirm the details are correct", "I cannot confirm"],
    });
    const fields = await db.formField.findMany({ where: { formId: made.formId }, orderBy: { position: "asc" } });
    expect(renderToStaticMarkup(createElement(ToastContext.Provider, { value: { toast: () => undefined } }, createElement(ResponseAnswersCard, { fields, answers: earlier.answers as Record<string, unknown> })))).toContain("I cannot confirm");
    await submit(made.publicId, post);
    const rows = await db.formSubmission.findMany({ where: { formId: made.formId } });
    expect(rows.map((row) => row.answers)).toEqual([{ declare: "No", why: "Details changed" }, { declare: "No", why: "Details changed" }]);
  });

  it("warns for a choice question whose stored list has nothing readable, and says which rewording keeps answers", async () => {
    const made = await makeForm("Harbourline choices unreadable", [{ ...EMPTY, options: [{}] }, DECLARE, { key: "typed", type: "SINGLE_CHOICE", label: "Typed", options: ["A", "B"] }]);
    const rows = await db.formField.findMany({ where: { formId: made.formId }, orderBy: { position: "asc" } });
    const [unreadable, declare, typed] = rows.map((row) => toEditableField(row, rows));
    expect(unreadable.noChoices).toBe(true);
    expect(declare.rewordKeepsValue).toBe(true);
    expect(typed.rewordKeepsValue).toBe(false);
  });

  it("saves a one-box declaration through the single-question edit, unchanged or reworded", async () => {
    const options = [{ label: "I have read the notice", value: "read", requiredSelected: true }];
    const made = await makeForm("Harbourline choices single edit", [{ key: "ack", type: "MULTIPLE_CHOICE", label: "Acknowledgement", options }]);
    const fieldId = made.ids.get("ack") ?? "";
    const stored = async () => (await db.formField.findUniqueOrThrow({ where: { id: fieldId } })).options;
    await saveFormField(ctx, { formId: made.formId, fieldId, choices: ["I have read the notice"] });
    expect(await stored()).toEqual(options);
    await saveFormField(ctx, { formId: made.formId, fieldId, choices: ["I read it"] });
    expect(await stored()).toEqual([{ label: "I read it", value: "read", requiredSelected: true }]);
  });

  it("saves a choice whose label is 600 characters long without refusing it", async () => {
    const longLine = "I confirm the wording of this long declaration in full, with every detail set out. ".repeat(8).trim();
    expect(longLine.length).toBeGreaterThan(600);
    const made = await makeForm("Harbourline choices long", [
      { key: "long", type: "SINGLE_CHOICE", label: "Long", options: [{ label: longLine, value: "long" }, { label: "No", value: "No" }] },
    ]);
    const fieldId = made.ids.get("long") ?? "";
    await saveFormField(ctx, { formId: made.formId, fieldId, label: "Long", isRequired: true, choices: [longLine, "No"] });
    const options = (await db.formField.findUniqueOrThrow({ where: { id: fieldId } })).options as { label: string }[];
    expect(options[0].label).toBe(longLine);
  });

  it("keeps every imported choice object when only the record mapping is set", async () => {
    const made = await makeForm("Harbourline choices mapping", [DECLARE]);
    const fieldId = made.ids.get("declare") ?? "";
    await setFieldMapping(ctx, { formId: made.formId, fieldId, mapTo: null });
    expect((await db.formField.findUniqueOrThrow({ where: { id: fieldId } })).options).toEqual({
      choices: DECLARE_OPTIONS,
      mapTo: null,
      presetId: null,
    });
  });

  it("shows the imported choices in the builder, with the required one marked as locked, and an empty list as no choices", async () => {
    const made = await makeForm("Harbourline choices builder", [MATTERS, EMPTY]);
    const rows = await db.formField.findMany({ where: { formId: made.formId }, orderBy: { position: "asc" } });
    const matters = rows.find((row) => row.key === "matters");
    const empty = rows.find((row) => row.key === "empty");
    if (!matters || !empty) throw new Error("expected both questions");
    const editable = toEditableField(matters, rows);
    expect(editable.choices).toEqual(["Adopt the statements", "Declare a dividend"]);
    expect(editable.lockedChoices).toEqual(["Adopt the statements"]);
    expect(toEditableField(empty, rows).noChoices).toBe(true);
  });

  it("keeps the imported choices when a list is detached from the question", async () => {
    const made = await makeForm("Harbourline choices detach", [DECLARE]);
    const fieldId = made.ids.get("declare") ?? "";
    await setFieldOptionPreset(ctx, { formId: made.formId, fieldId, presetId: null });
    expect((await db.formField.findUniqueOrThrow({ where: { id: fieldId } })).options).toMatchObject({ choices: DECLARE_OPTIONS });
  });

  it("keeps a label with a line break and double spaces when its one-line form is posted back", async () => {
    const options = [{ label: "I agree\nto  the terms", value: "Yes" }, { label: "No", value: "No" }];
    const made = await makeForm("Harbourline choices spacing", [{ ...DECLARE, options }]);
    const fieldId = made.ids.get("declare") ?? "";
    const stored = async () => (await db.formField.findUniqueOrThrow({ where: { id: fieldId } })).options;
    await saveFormField(ctx, { formId: made.formId, fieldId, label: "Declaration", isRequired: true, choices: ["I agree to the terms", "No"] });
    expect(await stored()).toEqual(options);
    await saveFormField(ctx, { formId: made.formId, fieldId, choices: ["I agree to the terms", "No"] });
    expect(await stored()).toEqual(options);
    await saveFormField(ctx, { formId: made.formId, fieldId, choices: ["No", "I agree to the terms"] });
    expect(await stored()).toEqual([options[1], options[0]]);
  });
});
