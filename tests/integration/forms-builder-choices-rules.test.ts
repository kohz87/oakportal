import "./load-test-env";
import { randomBytes } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import type { FormFieldType } from "@/generated/prisma/enums";
import { db } from "@/lib/db/client";
import type { Ctx } from "@/lib/ctx/types";
import { ValidationError } from "@/lib/errors";
import { POST as submitPost } from "@/app/(public)/f/[publicId]/submit/route";
import { saveFormFieldAction } from "@/app/(staff)/documents/forms/[id]/builder/actions/save-form-field-action";
import { toEditableField } from "@/app/(staff)/documents/forms/[id]/builder/_lib/to-editable-field";
import { loadFormPreview } from "@/app/(staff)/preview/_lib/load-form-preview";
import { createForm } from "@/server/forms/create-form";
import { removeFormField } from "@/server/forms/remove-form-field";
import { questionVersion } from "@/server/forms/question-version";
import { saveFormField } from "@/server/forms/save-form-field";
import { setFieldOptionPreset } from "@/server/forms/set-field-option-preset";
import { setFormStatus } from "@/server/forms/set-form-status";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";
import { socketIpHeaders } from "./helpers/socket-ip-headers";

// The panel's save runs as the signed-in person; the action reads that person from the session.
const session = vi.hoisted(() => ({ ctx: null as unknown }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => session.ctx }));
vi.mock("@/app/(staff)/documents/forms/_lib/revalidate-forms", () => ({ revalidateForms: () => undefined }));

const GRANTS: [string, PermissionAction][] = [
  ["forms", "READ"],
  ["forms", "CREATE"],
  ["forms", "UPDATE"],
];

let workspaceId: string;
let ctx: Ctx;

beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "ef".repeat(32);
  const ws = await makeWorkspace("forms-builder-choices-rules");
  const role = await makeRole(ws.id, GRANTS);
  const user = await makeUser({ name: "Mei Ling Tan" });
  await makeMembership(user.id, ws.id, role.id);
  workspaceId = ws.id;
  ctx = personCtx(user.id, ws.id, role.id);
  session.ctx = ctx;
});

afterAll(async () => {
  await deleteTestWorkspace(db, workspaceId);
});

interface Row {
  key: string;
  type: FormFieldType;
  label: string;
  isRequired?: boolean;
  options?: unknown;
  condition?: unknown;
}

// A made-up form with the rows as the database holds them, in the order given.
async function makeForm(title: string, rows: Row[], status: "DRAFT" | "PUBLISHED" = "DRAFT") {
  const form = await createForm(ctx, { title });
  const publicId = "bc-" + randomBytes(6).toString("hex");
  await db.form.update({ where: { id: form.id }, data: { publicId, slug: "choices-" + randomBytes(4).toString("hex"), status } });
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
        options: (row.options ?? []) as never,
        ...(row.condition === undefined ? {} : { condition: row.condition as never }),
      },
    });
    ids.set(row.key, created.id);
  }
  return { formId: form.id, publicId, ids, id: (key: string) => ids.get(key) ?? "" };
}

const stored = (id: string) => db.formField.findUniqueOrThrow({ where: { id } });
const DECLARE: Row = {
  key: "declare",
  type: "SINGLE_CHOICE",
  label: "Declaration",
  isRequired: true,
  options: [
    { label: "I confirm the details are correct", value: "Yes" },
    { label: "I do not confirm", value: "No" },
  ],
};
const REASON: Row = { key: "reason", type: "SHORT_TEXT", label: "Reason" };
const save = (formId: string, fieldId: string, condition: { fieldKey: string; equals: string } | null) =>
  saveFormField(ctx, { formId, fieldId, label: "Reason", isRequired: true, condition });

describe("a rule on a choice question keeps the choice's stored value", () => {
  it("turns the wording picked in the builder into the value a client's answer is compared with", async () => {
    const made = await makeForm("Rule by wording", [DECLARE, REASON]);
    await save(made.formId, made.id("reason"), { fieldKey: "declare", equals: "I do not confirm" });
    expect((await stored(made.id("reason"))).condition).toEqual({ fieldKey: "declare", equals: "No" });
    await saveFormField(ctx, { formId: made.formId, fieldId: made.id("reason"), condition: { fieldKey: "declare", equals: "I confirm the details are correct" } });
    expect((await stored(made.id("reason"))).condition).toEqual({ fieldKey: "declare", equals: "Yes" });
  });

  it("makes the dependent question required when the client answers with that value", async () => {
    const made = await makeForm("Rule submit", [DECLARE, REASON], "PUBLISHED");
    await save(made.formId, made.id("reason"), { fieldKey: "declare", equals: "I do not confirm" });
    const post = (pairs: [string, string][]) => {
      const body = new URLSearchParams(pairs).toString();
      const headers = { "content-type": "application/x-www-form-urlencoded", "content-length": String(Buffer.byteLength(body)), ...socketIpHeaders("203.0.113." + (1 + Math.floor(Math.random() * 250))) };
      return submitPost(new Request("http://forms.test/f/" + made.publicId + "/submit", { method: "POST", headers, body }), { params: Promise.resolve({ publicId: made.publicId }) });
    };
    await post([["answer:declare", "No"]]);
    expect(await db.formSubmission.count({ where: { formId: made.formId } })).toBe(0);
    await post([["answer:declare", "No"], ["answer:reason", "Figures wrong"]]);
    expect(await db.formSubmission.count({ where: { formId: made.formId } })).toBe(1);
  });

  it("refuses wording that is none of the choices and leaves the rule as it was", async () => {
    const made = await makeForm("Rule unknown", [DECLARE, { ...REASON, condition: { fieldKey: "declare", equals: "Yes" } }]);
    await expect(save(made.formId, made.id("reason"), { fieldKey: "declare", equals: "Maybe" })).rejects.toThrow(ValidationError);
    await expect(saveFormField(ctx, { formId: made.formId, fieldId: made.id("reason"), condition: { fieldKey: "declare", equals: "Maybe" } })).rejects.toThrow(/Choose one/);
    expect((await stored(made.id("reason"))).condition).toEqual({ fieldKey: "declare", equals: "Yes" });
  });

  it("saves a choice value of 300 characters", async () => {
    const long = "x".repeat(300);
    const made = await makeForm("Rule long", [{ ...DECLARE, options: [{ label: "Long", value: long }, { label: "Short", value: "S" }] }, REASON]);
    await save(made.formId, made.id("reason"), { fieldKey: "declare", equals: long });
    expect((await stored(made.id("reason"))).condition).toEqual({ fieldKey: "declare", equals: long });
  });
});

describe("a rule picked from the choice list is accepted however the choice was stored", () => {
  const panelPost = async (made: { formId: string; id: (key: string) => string }, answer: string) => {
    const data = new FormData();
    for (const [name, value] of [["formId", made.formId], ["fieldId", made.id("reason")], ["label", "Reason"], ["isRequired", "on"], ["seenVersion", questionVersion(await stored(made.id("reason")))], ["conditionJson", JSON.stringify({ fieldKey: "declare", equals: answer })]]) data.set(name, value);
    return saveFormFieldAction({ ok: true, formId: made.formId } as never, data);
  };

  it("finds a padded value and a two-line wording from what the panel posts", async () => {
    const padded = await makeForm("Rule padded", [{ ...DECLARE, options: [{ label: "Main board", value: " MB " }, { label: "Other", value: "O" }] }, REASON]);
    expect(await panelPost(padded, "MB")).toMatchObject({ ok: true });
    expect((await stored(padded.id("reason"))).condition).toEqual({ fieldKey: "declare", equals: "MB" });
    const lines = await makeForm("Rule lines", [{ ...DECLARE, options: [{ label: "Line one\nline two" }, { label: "Other", value: "O" }] }, REASON]);
    expect(await panelPost(lines, "Line one\r\nline two")).toMatchObject({ ok: true });
    expect((await stored(lines.id("reason"))).condition).toEqual({ fieldKey: "declare", equals: "Line one\nline two" });
  });

  it("meets the saved rule when the client answers with the padded value", async () => {
    const made = await makeForm("Rule padded submit", [{ ...DECLARE, options: [{ label: "Main board", value: " MB " }, { label: "Other", value: "O" }] }, REASON], "PUBLISHED");
    await panelPost(made, "MB");
    const post = (pairs: [string, string][]) => {
      const body = new URLSearchParams(pairs).toString();
      const headers = { "content-type": "application/x-www-form-urlencoded", "content-length": String(Buffer.byteLength(body)), ...socketIpHeaders("203.0.113." + (1 + Math.floor(Math.random() * 250))) };
      return submitPost(new Request("http://forms.test/f/" + made.publicId + "/submit", { method: "POST", headers, body }), { params: Promise.resolve({ publicId: made.publicId }) });
    };
    await post([["answer:declare", " MB "]]);
    expect(await db.formSubmission.count({ where: { formId: made.formId } })).toBe(0);
    await post([["answer:declare", " MB "], ["answer:reason", "Listed"]]);
    expect(await db.formSubmission.count({ where: { formId: made.formId } })).toBe(1);
  });

  it("saves a choice value of 1,500 characters", async () => {
    const long = "y".repeat(1500);
    const made = await makeForm("Rule very long", [{ ...DECLARE, options: [{ label: "Long", value: long }, { label: "Short", value: "S" }] }, REASON]);
    await save(made.formId, made.id("reason"), { fieldKey: "declare", equals: long });
    expect((await stored(made.id("reason"))).condition).toEqual({ fieldKey: "declare", equals: long });
  });

  it("keeps typed text for a short text question that still carries a list it never uses", async () => {
    const made = await makeForm("Rule text", [{ key: "declare", type: "SHORT_TEXT", label: "Declaration", options: ["Yes", "No"] }, REASON]);
    await save(made.formId, made.id("reason"), { fieldKey: "declare", equals: "Maybe" });
    expect((await stored(made.id("reason"))).condition).toEqual({ fieldKey: "declare", equals: "Maybe" });
  });
});

describe("a mapped question refuses coded imported choices however they arrive", () => {
  const MAPPED = { choices: [{ label: "Singaporean", value: "Singaporean" }], mapTo: "contact.nationality", presetId: null };
  const preset = (name: string, options: unknown[]) =>
    db.formOptionPreset.create({ data: { workspaceId, name, normalizedKey: name.toLowerCase() + randomBytes(3).toString("hex"), options: options as never, optionCount: options.length } });

  it("refuses a coded list applied to it, in the panel and on its own, and accepts a plain one", async () => {
    const made = await makeForm("Mapped list", [{ key: "nat", type: "DROPDOWN", label: "Nationality", options: MAPPED }]);
    const coded = await preset("Codes", [{ label: "Singaporean", value: "SG" }]);
    const plain = await preset("Words", [{ label: "Malaysian", value: "Malaysian" }]);
    await expect(saveFormField(ctx, { formId: made.formId, fieldId: made.id("nat"), label: "Nationality", isRequired: false, presetId: coded.id })).rejects.toThrow(/cannot be mapped yet/);
    await expect(setFieldOptionPreset(ctx, { formId: made.formId, fieldId: made.id("nat"), presetId: coded.id })).rejects.toThrow(/cannot be mapped yet/);
    expect((await stored(made.id("nat"))).options).toEqual(MAPPED);
    await setFieldOptionPreset(ctx, { formId: made.formId, fieldId: made.id("nat"), presetId: plain.id });
    expect((await stored(made.id("nat"))).options).toMatchObject({ mapTo: "contact.nationality", presetId: plain.id });
  });

  it("refuses rewording a coded imported choice on a mapped question in the panel", async () => {
    const coded = { choices: [{ label: "Singaporean", value: "SG" }], mapTo: "contact.nationality", presetId: null };
    const made = await makeForm("Mapped panel reword", [{ key: "nat", type: "DROPDOWN", label: "Nationality", options: coded }]);
    await expect(saveFormField(ctx, { formId: made.formId, fieldId: made.id("nat"), label: "Nationality", isRequired: false, choices: ["Singapore citizen"] })).rejects.toThrow(/cannot be mapped yet/);
    expect((await stored(made.id("nat"))).options).toEqual(coded);
  });

  it("refuses rewording a coded imported choice on a mapped question", async () => {
    const coded = { choices: [{ label: "Singaporean", value: "SG" }], mapTo: "contact.nationality", presetId: null };
    const made = await makeForm("Mapped reword", [{ key: "nat", type: "DROPDOWN", label: "Nationality", options: coded }]);
    await expect(saveFormField(ctx, { formId: made.formId, fieldId: made.id("nat"), choices: ["Singapore citizen"] })).rejects.toThrow(/cannot be mapped yet/);
    expect((await stored(made.id("nat"))).options).toEqual(coded);
  });
});

describe("choice problems", () => {
  const dup: Row = { key: "colour", type: "DROPDOWN", label: "Colour", options: [{ label: "Red", value: "x" }, { label: "Blue", value: "x" }] };
  const nested: Row = { key: "kind", type: "DROPDOWN", label: "Kind", options: [{ label: "A", value: "A", childOptions: [{ label: "Deep", value: "deep" }] }, { label: "B", value: "B" }] };
  const onNested: Row = { key: "more", type: "SHORT_TEXT", label: "More", condition: { logic: "and", rules: [{ fieldKey: "kind", operator: "equals", value: "deep" }] } };

  it("blocks publishing for duplicate values and for a rule on a nested choice, naming the question", async () => {
    const a = await makeForm("Dup", [dup]);
    await expect(setFormStatus(ctx, a.formId, "PUBLISHED")).rejects.toThrow(/Colour has choices that save the same answer/);
    const b = await makeForm("Nested rule", [nested, onNested]);
    await expect(setFormStatus(ctx, b.formId, "PUBLISHED")).rejects.toThrow(/More has a show or hide rule that depends on a choice nested under another choice/);
    expect((await db.form.findUniqueOrThrow({ where: { id: b.formId } })).status).toBe("DRAFT");
  });

  it("can be cleared by adding one choice again with new wording, saving, then removing the old line", async () => {
    const made = await makeForm("Dup fix", [dup]);
    const panel = (choices: string[]) => saveFormField(ctx, { formId: made.formId, fieldId: made.id("colour"), label: "Colour", isRequired: false, choices });
    await panel(["Red", "Blue", "Blue again"]);
    await panel(["Red", "Blue again"]);
    await setFormStatus(ctx, made.formId, "PUBLISHED");
    expect((await db.form.findUniqueOrThrow({ where: { id: made.formId } })).status).toBe("PUBLISHED");
  });

  it("names a question whose rule waits for a nested choice even on a form that is already published", async () => {
    const made = await makeForm("Live nested", [nested, onNested], "PUBLISHED");
    expect((await loadFormPreview(ctx, made.formId)).optionProblemLines).toContain("More: Its show or hide rule waits for a choice nested under another choice, which rules cannot see, so the rule never matches.");
  });

  it("publishes with the other problems, which only warn", async () => {
    const other: Row = { key: "other", type: "SINGLE_CHOICE", label: "Other", options: [{ label: "Other", value: "o", allowTextInput: true, condition: { fieldKey: "kind", equals: "A" } }, { label: "Two", value: "t" }] };
    const made = await makeForm("Warn only", [nested, other]);
    await setFormStatus(ctx, made.formId, "PUBLISHED");
    expect((await db.form.findUniqueOrThrow({ where: { id: made.formId } })).status).toBe("PUBLISHED");
  });

  it("leaves a form that is already published published, even with a duplicate", async () => {
    const made = await makeForm("Already live", [dup], "PUBLISHED");
    await setFormStatus(ctx, made.formId, "PUBLISHED");
    expect((await db.form.findUniqueOrThrow({ where: { id: made.formId } })).status).toBe("PUBLISHED");
  });

  it("tells the builder and the preview in plain words", async () => {
    const made = await makeForm("Plain words", [dup]);
    const row = await stored(made.id("colour"));
    expect(toEditableField(row, [row]).optionProblems).toEqual(["Two choices save the same answer, so a client's pick can show as the other one."]);
    expect((await loadFormPreview(ctx, made.formId)).optionProblemLines).toEqual(["Colour: Two choices save the same answer, so a client's pick can show as the other one."]);
  });
});

describe("removing a question that another question's rule reads", () => {
  const removals = () => db.auditLog.count({ where: { workspaceId, action: "FORM_FIELD_REMOVED" } });

  it("is refused for a nested imported rule and for a simple one, with nothing deleted", async () => {
    const nestedRule = { logic: "or", rules: [{ logic: "and", rules: [{ fieldKey: "declare", operator: "equals", value: "No" }] }] };
    const made = await makeForm("Remove nested", [DECLARE, { ...REASON, condition: nestedRule }]);
    const simple = await makeForm("Remove simple", [DECLARE, { ...REASON, condition: { fieldKey: "declare", equals: "No" } }]);
    const before = await removals();
    for (const form of [made, simple]) {
      await expect(removeFormField(ctx, { formId: form.formId, fieldId: form.id("declare") })).rejects.toThrow(/Remove or change the show or hide rule on Reason first/);
      expect(await db.formField.count({ where: { formId: form.formId } })).toBe(2);
      expect((await stored(form.id("reason"))).position).toBe(2);
    }
    expect(await removals()).toBe(before);
  });

  it("still works for a question nothing refers to", async () => {
    const made = await makeForm("Remove free", [DECLARE, REASON]);
    await removeFormField(ctx, { formId: made.formId, fieldId: made.id("declare") });
    expect((await stored(made.id("reason"))).position).toBe(1);
  });
});
