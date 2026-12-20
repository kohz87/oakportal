import "./load-test-env";
import { randomBytes } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import type { FormFieldType } from "@/generated/prisma/enums";
import { db } from "@/lib/db/client";
import type { Ctx } from "@/lib/ctx/types";
import { ValidationError } from "@/lib/errors";
import { addFormField } from "@/server/forms/add-form-field";
import { createForm } from "@/server/forms/create-form";
import { duplicateFormField } from "@/server/forms/duplicate-form-field";
import { listRecentSubmissions } from "@/server/forms/list-recent-submissions";
import { saveFormField } from "@/server/forms/save-form-field";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

// Regressions from the builder review: ID questions stay encrypted, captions and link text, FAQ items kept as stored, blank rule
// answers, the FAQ header, summary order, copies of unlabelled blocks, and responses of deleted forms. No PDF or mail is sent.
vi.mock("@/lib/pdf/html-to-pdf", () => ({
  htmlToPdf: async () => Buffer.from("pdf"),
}));

const GRANTS: [string, PermissionAction][] = [
  ["forms", "READ"],
  ["forms", "CREATE"],
  ["forms", "UPDATE"],
  ["forms", "DELETE"],
];

let workspaceId: string;
let ctx: Ctx;

beforeAll(async () => {
  const ws = await makeWorkspace("forms-review-fixes");
  const role = await makeRole(ws.id, GRANTS);
  const user = await makeUser({ name: "ZZ UX TEST Staff" });
  await makeMembership(user.id, ws.id, role.id);
  workspaceId = ws.id;
  ctx = personCtx(user.id, ws.id, role.id);
});

afterAll(async () => {
  await deleteTestWorkspace(db, workspaceId);
});

interface Row {
  key: string;
  type: FormFieldType;
  label: string | null;
  isRequired?: boolean;
  inputType?: string | null;
  subtext?: string | null;
  placeholder?: string | null;
  choices?: string[];
  options?: unknown;
  validation?: unknown;
  condition?: unknown;
}

// A made-up form with the questions in the order given. Settings are written as stored when given. Published when asked.
async function makeForm(title: string, rows: Row[], options: { settings?: unknown; publish?: boolean } = {}) {
  const form = await createForm(ctx, { title: "ZZ UX TEST " + title + " " + randomBytes(3).toString("hex") });
  await db.form.update({
    where: { id: form.id },
    data: {
      status: options.publish ? "PUBLISHED" : "DRAFT",
      publicId: "zz-" + randomBytes(6).toString("hex"),
      slug: "zz-ux-test-" + randomBytes(4).toString("hex"),
      ...(options.settings === undefined ? {} : { settings: options.settings as never }),
    },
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
        subtext: row.subtext ?? null,
        placeholder: row.placeholder ?? null,
        options: (row.options ?? { choices: row.choices ?? [], mapTo: null, presetId: null }) as never,
        ...(row.validation === undefined ? {} : { validation: row.validation as never }),
        ...(row.condition === undefined ? {} : { condition: row.condition as never }),
      },
    });
    ids.set(row.key, created.id);
  }
  return { formId: form.id, ids };
}


const fieldOf = (id: string) => db.formField.findUniqueOrThrow({ where: { id } });
const save = (formId: string, fieldId: string, label: string | null, extra: Record<string, unknown> = {}) =>
  saveFormField(ctx, { formId, fieldId, ...(label === null ? {} : { label }), isRequired: false, ...extra });
const idOf = (made: { ids: Map<string, string> }, key: string) => made.ids.get(key) ?? "";

describe("ID number questions stay encrypted", () => {
  const idMapped = { options: { choices: [], mapTo: "contact.idNumber", presetId: null } };

  it("refuses a copy of a mapped ID question whose label does not name an ID, since the copy loses the mapping", async () => {
    const made = await makeForm("Dup ID", [{ key: "doc_ref", type: "SHORT_TEXT", label: "Document reference", ...idMapped }]);
    await expect(duplicateFormField(ctx, { formId: made.formId, fieldId: idOf(made, "doc_ref") })).rejects.toThrow(ValidationError);
    expect(await db.formField.count({ where: { formId: made.formId } })).toBe(1);
  });

  it("still copies an ID question whose label names an ID, since the copy stays encrypted by its label", async () => {
    const made = await makeForm("Dup NRIC", [{ key: "nric", type: "SHORT_TEXT", label: "NRIC", ...idMapped }]);
    const copy = await duplicateFormField(ctx, { formId: made.formId, fieldId: idOf(made, "nric") });
    expect(copy.label).toBe("NRIC (copy)");
  });

  it("refuses to turn an unmapped NRIC short text question into long text", async () => {
    const made = await makeForm("Type ID", [{ key: "nric", type: "SHORT_TEXT", label: "NRIC" }]);
    await expect(save(made.formId, idOf(made, "nric"), "NRIC", { setupPatch: { type: "LONG_TEXT" } })).rejects.toThrow(ValidationError);
    expect((await fieldOf(idOf(made, "nric"))).type).toBe("SHORT_TEXT");
  });

  it("refuses a key rename that would stop an unmapped ID question counting as one", async () => {
    const made = await makeForm("Rename ID", [{ key: "passport_no", type: "SHORT_TEXT", label: "Reference" }]);
    await expect(save(made.formId, idOf(made, "passport_no"), "Reference", { setupPatch: { key: "reference_code" } })).rejects.toThrow(ValidationError);
  });

  it("lets a wrong mapping or an unlucky label be put right while no answers are stored, and refuses it once there are", async () => {
    const made = await makeForm("Fix ID", [
      { key: "doc_ref", type: "SHORT_TEXT", label: "Document reference", options: { choices: [], mapTo: "contact.idNumber", presetId: null } },
      { key: "year_end", type: "SHORT_TEXT", label: "Fin year end" },
    ]);
    await save(made.formId, idOf(made, "year_end"), "Financial year end");
    expect((await fieldOf(idOf(made, "year_end"))).label).toBe("Financial year end");
    await save(made.formId, idOf(made, "doc_ref"), "Document reference", { mapTo: null });
    expect(((await fieldOf(idOf(made, "doc_ref"))).options as { mapTo: unknown }).mapTo).toBeNull();

    const nric = await makeForm("Relabel ID", [{ key: "q1", type: "SHORT_TEXT", label: "NRIC" }]);
    await db.formSubmission.create({ data: { workspaceId, formId: nric.formId, status: "COMPLETED", answers: {}, submittedAt: new Date() } });
    await expect(save(nric.formId, idOf(nric, "q1"), "Reference")).rejects.toThrow(ValidationError);
  });
});

describe("information blocks", () => {
  it("saves an image caption and a link's text to subtext and reads them back there", async () => {
    const made = await makeForm("Captions", [
      { key: "pic", type: "PARAGRAPH", label: null, inputType: "info_image", placeholder: "https://example.test/zz.png" },
      { key: "go", type: "PARAGRAPH", label: null, inputType: "info_url", placeholder: "https://example.test/zz" },
    ]);
    await save(made.formId, idOf(made, "pic"), null, { setupPatch: { info: { caption: "ZZ caption" } } });
    await save(made.formId, idOf(made, "go"), null, { setupPatch: { info: { caption: "ZZ link text" } } });
    const pic = await fieldOf(idOf(made, "pic"));
    const go = await fieldOf(idOf(made, "go"));
    expect([pic.subtext, pic.helpText, pic.placeholder]).toEqual(["ZZ caption", null, "https://example.test/zz.png"]);
    expect([go.subtext, go.helpText]).toEqual(["ZZ link text", null]);
  });

  it("leaves a second FAQ item exactly as stored when only the first is edited, and keeps an imported header as stored", async () => {
    const items = [
      { label: "One", value: "a", bodyHtml: "<table><tr><td>ZZ</td></tr></table>", extra: 1 },
      { label: "Two", value: "b", bodyHtml: "<h2>ZZ two</h2>", extra: 2 },
    ];
    const made = await makeForm("Faq", [{ key: "faq", type: "PARAGRAPH", label: "Q & A <u>header</u>", inputType: "info_faq", options: items }]);
    await save(made.formId, idOf(made, "faq"), "Q & A <u>header</u>", {
      setupPatch: { info: { faqItems: [{ id: "a", header: "One edited", bodyHtml: items[0].bodyHtml }, { id: "b", header: "Two", bodyHtml: items[1].bodyHtml }] } },
    });
    const stored = await fieldOf(idOf(made, "faq"));
    expect(stored.options).toEqual([{ ...items[0], label: "One edited" }, items[1]]);
    expect(stored.label).toBe("Q & A <u>header</u>");
  });
});

describe("information block changes", () => {
  it("clears the old text and address when the information type changes, so nothing hidden is carried over", async () => {
    const made = await makeForm("Type switch", [
      { key: "note", type: "PARAGRAPH", label: null, inputType: "info_text", subtext: "<p>ZZ old body</p>" },
      { key: "pic", type: "PARAGRAPH", label: null, inputType: "info_image", subtext: "ZZ caption", placeholder: "https://example.test/zz.png" },
    ]);
    await save(made.formId, idOf(made, "note"), null, { setupPatch: { inputType: "info_image" } });
    expect((await fieldOf(idOf(made, "note"))).subtext).toBeNull();
    await save(made.formId, idOf(made, "pic"), null, { setupPatch: { inputType: "info_text" } });
    const pic = await fieldOf(idOf(made, "pic"));
    expect([pic.subtext, pic.placeholder]).toEqual([null, null]);
  });

  it("checks the address against the type it ends up with, and ignores a placeholder sent to a link", async () => {
    const made = await makeForm("Address", [{ key: "go", type: "PARAGRAPH", label: null, inputType: "info_url", placeholder: "http://example.test/zz" }]);
    await expect(save(made.formId, idOf(made, "go"), null, { setupPatch: { inputType: "info_image" } })).rejects.toThrow(/https/);
    await save(made.formId, idOf(made, "go"), null, { setupPatch: { placeholder: "javascript:alert(1)" } });
    expect((await fieldOf(idOf(made, "go"))).placeholder).toBe("http://example.test/zz");
    await save(made.formId, idOf(made, "go"), null, { setupPatch: { hideLabel: true } });
  });

  it("leaves FAQ text that differs only in edge spaces and line breaks exactly as stored", async () => {
    const items = [
      { label: "One", value: "a", bodyHtml: "<table><tr><td>ZZ</td></tr></table>\r\n" },
      { label: "Two", value: "b", bodyHtml: "<p>ZZ two</p>" },
    ];
    const made = await makeForm("Faq spaces", [{ key: "faq", type: "PARAGRAPH", label: "  Q & A \r\n", inputType: "info_faq", options: items }]);
    await save(made.formId, idOf(made, "faq"), "Q & A", {
      setupPatch: { info: { faqItems: [{ id: "a", header: "One", bodyHtml: "<table><tr><td>ZZ</td></tr></table>" }, { id: "b", header: "Two edited", bodyHtml: "<p>ZZ two</p>" }] } },
    });
    const stored = await fieldOf(idOf(made, "faq"));
    expect(stored.options).toEqual([items[0], { ...items[1], label: "Two edited" }]);
    expect(stored.label).toBe("  Q & A \r\n");
  });
});

describe("adding a question", () => {
  it("goes after the highest stored position, not after the count", async () => {
    const made = await makeForm("Gaps", [{ key: "a", type: "SHORT_TEXT", label: "A" }, { key: "b", type: "SHORT_TEXT", label: "B" }]);
    await db.formField.update({ where: { id: idOf(made, "b") }, data: { position: 5 } });
    const added = await addFormField(ctx, { formId: made.formId, type: "SHORT_TEXT", label: "ZZ new", isRequired: false, choices: [] });
    expect(added.position).toBe(6);
  });
});

describe("show or hide rules", () => {
  const earlier = { key: "kind", type: "SHORT_TEXT" as FormFieldType, label: "Kind" };

  it("refuses a rule with a blank answer, but lets an imported blank answer be saved unchanged", async () => {
    const made = await makeForm("Blank", [earlier, { key: "later", type: "SHORT_TEXT", label: "Later" }]);
    await expect(save(made.formId, idOf(made, "later"), "Later", { condition: { fieldKey: "kind", equals: "" } })).rejects.toThrow(/answer for every condition/);
    const imported = { fieldKey: "kind", operator: "equals", value: "" };
    const kept = await makeForm("Blank kept", [earlier, { key: "later", type: "SHORT_TEXT", label: "Later", condition: imported }]);
    await save(kept.formId, idOf(kept, "later"), "Later", { condition: imported, setupPatch: { placeholder: "ZZ" } });
    expect((await fieldOf(idOf(kept, "later"))).condition).toEqual(imported);
  });

  it("stores a not-equal rule as not_equals, not as an equals rule", async () => {
    const made = await makeForm("Operator", [earlier, { key: "later", type: "SHORT_TEXT", label: "Later" }]);
    await save(made.formId, idOf(made, "later"), "Later", { condition: { fieldKey: "kind", operator: "not_equals", value: "ZZ" } });
    expect((await fieldOf(idOf(made, "later"))).condition).toEqual({ fieldKey: "kind", operator: "not_equals", value: "ZZ" });
  });
});

describe("other review fixes", () => {
  it("adds a new summary column at the end and keeps the stored order of the others", async () => {
    const made = await makeForm("Summary order", [
      { key: "third", type: "SHORT_TEXT", label: "Third" },
      { key: "second", type: "SHORT_TEXT", label: "Second" },
      { key: "first", type: "SHORT_TEXT", label: "First" },
    ]);
    // Created third, second, first; placed first, second, third.
    // Updated in creation order, so a read with no order returns third, second, first.
    for (const [key, position] of [["third", 3], ["second", 2], ["first", 1]] as const) await db.formField.update({ where: { id: idOf(made, key) }, data: { position } });
    await db.form.update({ where: { id: made.formId }, data: { settings: { responseTable: { summaryFieldKeys: ["third", "first"] } } } });
    await save(made.formId, idOf(made, "second"), "Second", { setupPatch: { showOnSummary: true } });
    const settings = (await db.form.findUniqueOrThrow({ where: { id: made.formId } })).settings as { responseTable: { summaryFieldKeys: string[] } };
    expect(settings.responseTable.summaryFieldKeys).toEqual(["third", "first", "second"]);
  });

  it("keeps a copy of an unlabelled block unlabelled", async () => {
    const made = await makeForm("Unlabelled copy", [{ key: "note", type: "PARAGRAPH", label: null, inputType: "info_text", subtext: "<p>ZZ</p>" }]);
    const copy = await duplicateFormField(ctx, { formId: made.formId, fieldId: idOf(made, "note") });
    expect(copy.label).toBeNull();
  });

  it("leaves the responses of a form in the recycle bin out of the recent list", async () => {
    const made = await makeForm("Deleted", [{ key: "q", type: "SHORT_TEXT", label: "Q" }]);
    await db.formSubmission.create({ data: { workspaceId, formId: made.formId, status: "COMPLETED", answers: {}, submittedAt: new Date() } });
    expect((await listRecentSubmissions(ctx, 50)).some((row) => row.formId === made.formId)).toBe(true);
    await db.form.update({ where: { id: made.formId }, data: { deletedAt: new Date() } });
    expect((await listRecentSubmissions(ctx, 50)).some((row) => row.formId === made.formId)).toBe(false);
  });
});
