import "./load-test-env";
import { randomBytes } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { loadFormFields } from "@/server/forms/public/load-form-fields";
import { makeFormPublicCtx } from "@/server/forms/public/make-form-public-ctx";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeVaultUser } from "./helpers/make-vault-user";

// What a stored (imported) question hands to the public page: its subtext as the hint, its help text as a tooltip only
// when the tooltip is on, and a paragraph as an info block. Made-up questions in Oakcloud's stored shapes.
let workspaceId: string;
let formId: string;

beforeAll(async () => {
  const staff = await makeVaultUser("forms-public-content", [["forms", "READ"]]);
  workspaceId = staff.workspaceId;
  const suffix = randomBytes(4).toString("hex");
  const form = await db.form.create({ data: { workspaceId, title: "Harbourline Logistics onboarding", slug: "pc-" + suffix, publicId: "pc-" + suffix, status: "PUBLISHED" } });
  formId = form.id;
  const add = (key: string, position: number, data: Record<string, unknown>) =>
    db.formField.create({ data: { workspaceId, formId, key, position, label: key, isRequired: false, options: { choices: [] } as never, ...data } as never });
  await add("hinted", 1, { type: "SHORT_TEXT", subtext: "As on your registration.", helpText: "Staff wording" });
  await add("tipped", 2, { type: "SHORT_TEXT", helpText: "Ask the front desk", validation: { tooltipEnabled: true, tooltipMode: "inline", tooltipInfoBackgroundColor: "#e0f2fe" } });
  await add("note", 3, { type: "PARAGRAPH", inputType: "info_text", subtext: "<p>Read <b>this</b> first.</p><script>alert(1)</script>", validation: { infoInlineCard: true } });
  await add("heading", 4, { type: "PARAGRAPH", inputType: "info_heading_2", label: "Your company" });
});

afterAll(async () => {
  await deleteTestWorkspace(db, workspaceId);
});

describe("public question content from stored shapes", () => {
  it("reads subtext as the hint, and keeps help text hidden when the tooltip is off", async () => {
    const fields = await loadFormFields(makeFormPublicCtx(workspaceId, formId), formId);
    const hinted = fields.find((field) => field.key === "hinted")!;
    expect(hinted.hint).toEqual({ kind: "text", text: "As on your registration." });
    expect(hinted.tooltip).toBeUndefined();
    expect(hinted.helpTextHidden).toBe(true);
  });

  it("reads help text as a click tooltip with a token tint when the tooltip is on", async () => {
    const tipped = (await loadFormFields(makeFormPublicCtx(workspaceId, formId), formId)).find((field) => field.key === "tipped")!;
    expect(tipped.tooltip).toEqual({ content: { kind: "text", text: "Ask the front desk" }, mode: "click", tint: "blue" });
    expect(tipped.helpTextHidden).toBeUndefined();
  });

  it("reads a paragraph as a sanitised info block and a heading as a heading", async () => {
    const fields = await loadFormFields(makeFormPublicCtx(workspaceId, formId), formId);
    const note = fields.find((field) => field.key === "note")!;
    expect(note.info).toMatchObject({ kind: "text", inline: true, body: { kind: "html", html: "<p>Read <b>this</b> first.</p>" } });
    expect(fields.find((field) => field.key === "heading")!.info).toMatchObject({ kind: "heading", level: 2, title: "Your company" });
  });
});
