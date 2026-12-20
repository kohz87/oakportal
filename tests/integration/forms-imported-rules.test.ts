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
import { PermissionError, ValidationError } from "@/lib/errors";
import { createForm } from "@/server/forms/create-form";
import { draftProgress } from "@/server/forms/draft-progress";
import { publishForm } from "@/server/forms/publish-form";
import { renderResponsePdf } from "@/server/forms/render-response-pdf";
import { fileInputName } from "@/server/forms/public/file-input-name";
import { makePdfBytes } from "./helpers/make-pdf-bytes";
import { removeFieldRule } from "@/server/forms/remove-field-rule";
import { reorderFormFields } from "@/server/forms/reorder-form-fields";
import { saveFormField } from "@/server/forms/save-form-field";
import { resolveDraftToken } from "@/server/forms/public/resolve-draft-token";
import { loadFormPageState } from "@/app/(public)/f/[publicId]/_lib/load-form-page-state";
import { POST as saveDraftPost } from "@/app/(public)/f/[publicId]/save-draft/route";
import { POST as submitPost } from "@/app/(public)/f/[publicId]/submit/route";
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
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-imported-rules-"));
  process.env.STORAGE_PATH = storageDir;
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  process.env.APP_PUBLIC_URL = "https://forms.example.test";
  const ws = await makeWorkspace("forms-imported-rules");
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
  choices?: string[];
  options?: unknown;
  condition?: unknown;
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
        options: (row.options ?? { choices: row.choices ?? [], mapTo: null, presetId: null }) as never,
        ...(row.condition === undefined ? {} : { condition: row.condition as never }),
      },
    });
    ids.set(row.key, created.id);
  }
  return { formId: form.id, publicId, ids };
}

const LISTING_RULE = { logic: "and", rules: [{ fieldKey: "company_type", operator: "equals", value: "Public" }] };
const EXTRA_RULE = {
  logic: "or",
  rules: [
    { fieldKey: "services", operator: "contains", value: "Payroll" },
    {
      logic: "and",
      rules: [
        { fieldKey: "company_type", operator: "equals", value: "Public" },
        { fieldKey: "note", operator: "not_empty" },
      ],
    },
  ],
};
const LISTING_ROW: Row = {
  key: "public_listing",
  type: "DROPDOWN",
  label: "Listing market",
  isRequired: true,
  options: [{ label: "Mainboard", value: "MB" }],
  condition: LISTING_RULE,
};
const COMPANY_ROW: Row = { key: "company_type", type: "SINGLE_CHOICE", label: "Type of company", isRequired: true, choices: ["Private", "Public"] };
const SERVICES_ROW: Row = { key: "services", type: "MULTIPLE_CHOICE", label: "Services", choices: ["Payroll", "Tax"] };
const NOTE_ROW: Row = { key: "note", type: "SHORT_TEXT", label: "Note" };
const PRIVATE_ROW: Row = {
  key: "private_detail",
  type: "SHORT_TEXT",
  label: "Private detail",
  isRequired: true,
  condition: { fieldKey: "company_type", operator: "equals", value: "Private" },
};
const EXTRA_ROW: Row = { key: "extra", type: "SHORT_TEXT", label: "Extra detail", isRequired: true, condition: EXTRA_RULE };
const REASON_ROW: Row = {
  key: "reason",
  type: "SHORT_TEXT",
  label: "Reason",
  isRequired: true,
  condition: { fieldKey: "note", operator: "not_equals", value: "skip" },
};
const CONTACT_ROW: Row = { key: "contact_name", type: "SHORT_TEXT", label: "Contact name", isRequired: true };

// The full made-up form from the imported shapes: every rule here is one Oakcloud writes.
const FULL_ROWS = [COMPANY_ROW, SERVICES_ROW, NOTE_ROW, PRIVATE_ROW, LISTING_ROW, EXTRA_ROW, REASON_ROW, CONTACT_ROW];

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

describe("a published form with imported show or hide rules", () => {
  it("accepts a private company without the questions that are hidden, and stores only the shown answers", async () => {
    const made = await makeForm("Harbourline intake private", FULL_ROWS, true);
    const res = await submit(made.publicId, [
      ["answer:company_type", "Private"],
      ["answer:private_detail", "Warehouse lease"],
      ["answer:contact_name", "Mei Ling Tan"],
    ]);
    expect(locationOf(res).get("done")).toBe("1");
    const row = await db.formSubmission.findFirstOrThrow({ where: { formId: made.formId } });
    expect(Object.keys(row.answers as object).sort()).toEqual(["company_type", "contact_name", "private_detail"]);
  });

  it("discards answers to hidden questions that a client posts anyway", async () => {
    const made = await makeForm("Harbourline intake hidden posts", FULL_ROWS, true);
    const res = await submit(made.publicId, [
      ["answer:company_type", "Private"],
      ["answer:private_detail", "Warehouse lease"],
      ["answer:public_listing", "MB"],
      ["answer:extra", "ignored"],
      ["answer:reason", "ignored"],
      ["answer:contact_name", "Mei Ling Tan"],
    ]);
    expect(locationOf(res).get("done")).toBe("1");
    const row = await db.formSubmission.findFirstOrThrow({ where: { formId: made.formId } });
    expect(Object.keys(row.answers as object).sort()).toEqual(["company_type", "contact_name", "private_detail"]);
  });

  it("refuses a private company that leaves the shown private question blank", async () => {
    const made = await makeForm("Harbourline intake blank", FULL_ROWS, true);
    const res = await submit(made.publicId, [
      ["answer:company_type", "Private"],
      ["answer:private_detail", ""],
      ["answer:contact_name", "Mei Ling Tan"],
    ]);
    expect(locationOf(res).get("done")).toBeNull();
    expect(await submissionCount(made.formId)).toBe(0);
  });

  it("requires the question that a nested or-rule shows, and accepts once it is answered", async () => {
    const made = await makeForm("Harbourline intake payroll", FULL_ROWS, true);
    const base: [string, string][] = [
      ["answer:company_type", "Private"],
      ["answer:private_detail", "Warehouse lease"],
      ["answer:services", "Payroll"],
      ["answer:contact_name", "Mei Ling Tan"],
    ];
    expect(locationOf(await submit(made.publicId, base)).get("done")).toBeNull();
    expect(await submissionCount(made.formId)).toBe(0);
    const accepted = await submit(made.publicId, [...base, ["answer:extra", "Payroll bureau"]]);
    expect(locationOf(accepted).get("done")).toBe("1");
    expect(await submissionCount(made.formId)).toBe(1);
  });

  it("refuses a public company that leaves the imported choice question blank", async () => {
    const rows = FULL_ROWS.filter((row) => row.key !== "extra" && row.key !== "reason");
    const made = await makeForm("Harbourline intake public listing", rows, true);
    const res = await submit(made.publicId, [
      ["answer:company_type", "Public"],
      ["answer:note", "hello"],
      ["answer:contact_name", "Mei Ling Tan"],
    ]);
    expect(locationOf(res).get("done")).toBeNull();
    expect(await submissionCount(made.formId)).toBe(0);
  });

  it("requires the nested questions when only the nested group is present", async () => {
    const rows = FULL_ROWS.filter((row) => row.key !== "public_listing");
    const made = await makeForm("Harbourline intake nested", rows, true);
    const base: [string, string][] = [
      ["answer:company_type", "Public"],
      ["answer:note", "hello"],
      ["answer:contact_name", "Mei Ling Tan"],
    ];
    expect(locationOf(await submit(made.publicId, base)).get("done")).toBeNull();
    const answered = await submit(made.publicId, [...base, ["answer:extra", "Listed"], ["answer:reason", "Growth"]]);
    expect(locationOf(answered).get("done")).toBe("1");
    expect(await submissionCount(made.formId)).toBe(1);
  });

  it("saves a draft without the answers to hidden questions", async () => {
    const made = await makeForm("Harbourline draft hidden", FULL_ROWS, true);
    const saved = await saveDraft(made.publicId, [
      ["answer:company_type", "Private"],
      ["answer:private_detail", "Warehouse lease"],
      ["answer:public_listing", "MB"],
      ["answer:extra", "ignored"],
      ["answer:reason", "ignored"],
    ]);
    expect(saved.status).toBe(303);
    const token = locationOf(saved).get("draft") ?? "";
    const resolved = await resolveDraftToken(token);
    const draft = await db.formDraft.findFirstOrThrow({ where: { id: resolved?.draftId } });
    expect(Object.keys(draft.answers as object).sort()).toEqual(["company_type", "private_detail"]);
  });

  it("shows every question on a fresh page, with the rule-affected ones not required in the browser", async () => {
    const made = await makeForm("Harbourline page state", FULL_ROWS, true);
    const page = await loadFormPageState({ workspaceId, formId: made.formId, draft: null, link: null, done: false, msg: null });
    if (page.kind !== "form") throw new Error("expected the form");
    expect(page.form.fields.map((field) => field.key)).toEqual(FULL_ROWS.map((row) => row.key));
    const required = Object.fromEntries(page.form.fields.map((field) => [field.key, field.isRequired]));
    expect(required.private_detail).toBe(false);
    expect(required.public_listing).toBe(false);
    expect(required.extra).toBe(false);
    expect(required.reason).toBe(false);
    expect(required.contact_name).toBe(true);
    expect(required.company_type).toBe(true);
  });

  it("publishes a form with these rules, and refuses one whose rule cannot be checked", async () => {
    const supported = await makeForm("Harbourline publish supported", FULL_ROWS);
    await publishForm(ctx, supported.formId);
    const live = await db.form.findUniqueOrThrow({ where: { id: supported.formId } });
    expect(live.status).toBe("PUBLISHED");

    const matches = await makeForm("Harbourline publish matches", [
      COMPANY_ROW,
      { ...NOTE_ROW, condition: { fieldKey: "company_type", operator: "matches", value: "x" } },
    ]);
    await expect(publishForm(ctx, matches.formId)).rejects.toThrow(/cannot check/);

    const missing = await makeForm("Harbourline publish missing", [
      COMPANY_ROW,
      { ...NOTE_ROW, condition: { fieldKey: "no_such_question", operator: "is_empty" } },
    ]);
    await expect(publishForm(ctx, missing.formId)).rejects.toThrow(/cannot check/);
    expect((await db.form.findUniqueOrThrow({ where: { id: missing.formId } })).status).toBe("DRAFT");
  });

  it("keeps a rule the editor cannot hold through a label change, and refuses a change to it unless the person chooses to replace it", async () => {
    const made = await makeForm("Harbourline rule keep", FULL_ROWS);
    const listingId = made.ids.get("public_listing") ?? "";
    // A group inside an and group: the editor has no screen for it, so it stays as stored.
    const nested = { logic: "and", rules: [{ logic: "or", rules: [{ fieldKey: "company_type", operator: "equals", value: "Private" }] }, { fieldKey: "company_type", operator: "not_empty" }] };
    await db.formField.update({ where: { id: listingId }, data: { condition: nested } });
    await saveFormField(ctx, { formId: made.formId, fieldId: listingId, label: "Listing", isRequired: true });
    const kept = await db.formField.findUniqueOrThrow({ where: { id: listingId } });
    expect(kept.label).toBe("Listing");
    expect(kept.condition).toEqual(nested);

    const simple = { fieldKey: "company_type", equals: "Private" };
    await expect(saveFormField(ctx, { formId: made.formId, fieldId: listingId, label: "Listing", isRequired: true, condition: simple })).rejects.toThrow(ValidationError);
    await expect(saveFormField(ctx, { formId: made.formId, fieldId: listingId, label: "Listing", isRequired: true, condition: null })).rejects.toThrow(ValidationError);
    expect((await db.formField.findUniqueOrThrow({ where: { id: listingId } })).condition).toEqual(nested);

    await saveFormField(ctx, { formId: made.formId, fieldId: listingId, label: "Listing", isRequired: true, condition: simple, replaceRule: true });
    expect((await db.formField.findUniqueOrThrow({ where: { id: listingId } })).condition).toEqual(simple);
    const audit = await db.auditLog.findFirstOrThrow({ where: { workspaceId, resourceId: made.formId, summary: { contains: "Replaced" } } });
    expect(audit.summary).toContain("Replaced");
  });

  it("edits an imported group rule in place with a plain save, no Replace step (the rule the editor can hold)", async () => {
    const made = await makeForm("Harbourline rule edit", FULL_ROWS);
    const listingId = made.ids.get("public_listing") ?? "";
    const edited = { fieldKey: "company_type", operator: "not_empty" };
    await saveFormField(ctx, { formId: made.formId, fieldId: listingId, label: "Listing", isRequired: true, condition: edited });
    expect((await db.formField.findUniqueOrThrow({ where: { id: listingId } })).condition).toEqual(edited);
  });

  it("removes an imported rule on purpose, audits it once, and refuses a reader or a simple condition", async () => {
    const made = await makeForm("Harbourline rule remove", FULL_ROWS);
    const listingId = made.ids.get("public_listing") ?? "";
    const readerUser = await makeUser({ name: "Read Only" });
    const readerRole = await makeRole(workspaceId, [["forms", "READ"]]);
    await makeMembership(readerUser.id, workspaceId, readerRole.id);
    const reader = personCtx(readerUser.id, workspaceId, readerRole.id);
    await expect(removeFieldRule(reader, { formId: made.formId, fieldId: listingId })).rejects.toThrow(PermissionError);
    expect((await db.formField.findUniqueOrThrow({ where: { id: listingId } })).condition).toEqual(LISTING_RULE);

    const simple = await makeForm("Harbourline simple rule", [COMPANY_ROW, { ...NOTE_ROW, condition: { fieldKey: "company_type", equals: "Private" } }]);
    await expect(removeFieldRule(ctx, { formId: simple.formId, fieldId: simple.ids.get("note") ?? "" })).rejects.toThrow(ValidationError);

    await removeFieldRule(ctx, { formId: made.formId, fieldId: listingId });
    expect((await db.formField.findUniqueOrThrow({ where: { id: listingId } })).condition).toBeNull();
    const audits = await db.auditLog.findMany({ where: { workspaceId, action: "FORM_FIELD_RULE_REMOVED", resourceId: made.formId } });
    expect(audits).toHaveLength(1);
  });

  it("reorders and saves questions when an imported rule points at a later question", async () => {
    const made = await makeForm("Harbourline reorder", [
      { key: "first", type: "SHORT_TEXT", label: "First", condition: { fieldKey: "second", operator: "equals", value: "on" } },
      { key: "second", type: "SHORT_TEXT", label: "Second" },
      { key: "third", type: "SHORT_TEXT", label: "Third" },
    ]);
    const ids = ["first", "third", "second"].map((key) => made.ids.get(key) ?? "");
    await reorderFormFields(ctx, { formId: made.formId, fieldIds: ids });
    await saveFormField(ctx, { formId: made.formId, fieldId: made.ids.get("third") ?? "", label: "Renamed", isRequired: false });
    expect((await db.formField.findUniqueOrThrow({ where: { id: made.ids.get("third") ?? "" } })).label).toBe("Renamed");
  });

  it("keeps an answer that depends on a file already in the draft", async () => {
    const made = await makeForm("Harbourline file rule", [
      { key: "upload", type: "FILE_UPLOAD", label: "Supporting file" },
      { key: "dependent", type: "SHORT_TEXT", label: "Upload note", condition: { fieldKey: "upload", operator: "not_empty" } },
    ], true);
    const first = await saveDraft(made.publicId, [["answer:dependent", "first"]]);
    const token = locationOf(first).get("draft") ?? "";
    const draftId = (await resolveDraftToken(token))?.draftId ?? "";
    const file = await db.storedFile.create({
      data: { workspaceId, storageKey: "test/" + randomBytes(6).toString("hex"), name: "note.pdf", mimeType: "application/pdf", sizeBytes: 10, sha256: randomBytes(32).toString("hex") },
    });
    await db.formUpload.create({ data: { workspaceId, formId: made.formId, draftId, fieldKey: "upload", fileId: file.id } });
    await saveDraft(made.publicId, [["draft", token], ["answer:dependent", "hello"]]);
    const draft = await db.formDraft.findFirstOrThrow({ where: { id: draftId } });
    expect((draft.answers as Record<string, unknown>).dependent).toBe("hello");
  });

  it("keeps a stored answer in the response view and counts only the shown questions for progress", async () => {
    const made = await makeForm("Harbourline views", FULL_ROWS, true);
    const fields = await db.formField.findMany({ where: { formId: made.formId }, orderBy: { position: "asc" } });
    const html = renderToStaticMarkup(
      createElement(
        ToastContext.Provider,
        { value: { toast: () => undefined } },
        createElement(ResponseAnswersCard, {
          fields,
          answers: { company_type: "Private", private_detail: "Warehouse lease", public_listing: "MB" },
        }),
      ),
    );
    expect(html).toContain("Private detail");
    expect(html).toContain("Listing market");

    const progress = draftProgress(fields, {
      company_type: "Private",
      services: ["Payroll"],
      note: "hello",
      private_detail: "Warehouse lease",
      extra: "Payroll bureau",
      reason: "Growth",
      contact_name: "Mei Ling Tan",
    });
    expect(progress).toBe(100);
  });

  it("does not keep a file sent for a hidden question", async () => {
    const made = await makeForm("Harbourline hidden file", [
      COMPANY_ROW,
      { key: "bizfile", type: "FILE_UPLOAD", label: "Business profile", condition: { fieldKey: "company_type", operator: "equals", value: "Public" } },
    ], true);
    const data = new FormData();
    data.set("answer:company_type", "Private");
    data.set(fileInputName("bizfile"), new File([Buffer.from(await makePdfBytes(["Harbourline Logistics profile"]))], "profile.pdf", { type: "application/pdf" }));
    const encoded = new Response(data);
    const body = Buffer.from(await encoded.arrayBuffer());
    const request = new Request("http://forms.test/f/" + made.publicId + "/submit", {
      method: "POST",
      headers: { "content-type": encoded.headers.get("content-type") ?? "", "content-length": String(body.byteLength), ...socketIpHeaders(ipFor()) },
      body,
    });
    expect(locationOf(await submitPost(request, params(made.publicId))).get("done")).toBe("1");
    expect(await db.formUpload.count({ where: { formId: made.formId } })).toBe(0);
  });

  it("keeps a stored answer in the response PDF even when its question is hidden now", async () => {
    const made = await makeForm("Harbourline pdf", FULL_ROWS, true);
    const submission = await db.formSubmission.create({
      data: { workspaceId, formId: made.formId, status: "COMPLETED", answers: { company_type: "Private", private_detail: "Warehouse lease", public_listing: "MB" }, submittedAt: new Date() },
    });
    await renderResponsePdf(ctx, { formId: made.formId, submissionId: submission.id });
    expect(pdfPages.at(-1)).toContain("Private detail");
    expect(pdfPages.at(-1)).toContain("Listing market");
  });

  it("removes a draft's file when its question is hidden by the time of submitting", async () => {
    const made = await makeForm("Harbourline hidden draft file", [
      COMPANY_ROW,
      { key: "bizfile", type: "FILE_UPLOAD", label: "Business profile", condition: { fieldKey: "company_type", operator: "equals", value: "Public" } },
    ], true);
    const token = locationOf(await saveDraft(made.publicId, [["answer:company_type", "Public"]])).get("draft") ?? "";
    const draftId = (await resolveDraftToken(token))?.draftId ?? "";
    const file = await db.storedFile.create({
      data: { workspaceId, storageKey: "test/" + randomBytes(6).toString("hex"), name: "profile.pdf", mimeType: "application/pdf", sizeBytes: 10, sha256: randomBytes(32).toString("hex") },
    });
    await db.formUpload.create({ data: { workspaceId, formId: made.formId, draftId, fieldKey: "bizfile", fileId: file.id } });
    expect(locationOf(await submit(made.publicId, [["draft", token], ["answer:company_type", "Private"]])).get("done")).toBe("1");
    expect(await db.formUpload.count({ where: { formId: made.formId } })).toBe(0);
  });
});
