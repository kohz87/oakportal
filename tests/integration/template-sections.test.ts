import "./load-test-env";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ValidationError, NotFoundError, PermissionError } from "@/lib/errors";
import { createPartial } from "@/server/templates/create-partial";
import { decidePreviewSections } from "@/server/templates/decide-preview-sections";
import { createTemplate } from "@/server/templates/create-template";
import { partialPreviewHtml } from "@/server/templates/partial-preview-html";
import { getTemplate } from "@/server/templates/get-template";
import { renderTemplatePdf } from "@/server/templates/render-template-pdf";
import { saveTemplateFieldTypes } from "@/server/templates/save-template-field-types";
import { updateTemplate } from "@/server/templates/update-template";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import { db } from "@/lib/db/client";
import { makeRole } from "./helpers/make-role";
import { makeVaultUser } from "./helpers/make-vault-user";

const printed = vi.hoisted(() => ({ html: "" }));
vi.mock("@/lib/pdf/html-to-pdf", () => ({
  htmlToPdf: async ({ html }: { html: string }) => {
    printed.html = html;
    return new Uint8Array([1]);
  },
}));

const GRANTS: [string, "CREATE" | "READ" | "UPDATE" | "DELETE"][] = [["templates", "CREATE"], ["templates", "READ"], ["templates", "UPDATE"], ["partials", "CREATE"]];
const para = (text: string) => ({ type: "paragraph", content: [{ type: "text", text }] });
const section = (id: string, text: string, attrs: Partial<SectionAttrs> = {}) => ({ type: "oakSection", attrs: { ...newSectionAttrs(id, "Part " + id, "required"), ...attrs }, content: [para(text)] });
const doc = (...content: object[]) => ({ type: "doc", content });
const BASE = { name: "ZZ UX TEST resolution", category: "RESOLUTION", pageSize: "A4" } as const;
const SECTIONED = doc(
  section("a", "ZZ opening of {{meeting.venue}}"),
  section("b", "ZZ nominee clause", { use: "off", rule: { field: "nominee", op: "equals", value: "Yes" } }),
  section("c", "ZZ bank clause", { use: "on" }),
);

describe("sections in templates (integration)", () => {
  beforeEach(() => void (printed.html = ""));

  it("stores the sections with the fields each uses, and keeps a question's type through a save", async () => {
    const user = await makeVaultUser("template-sections", GRANTS);
    const { value } = await createTemplate(user.ctx, { ...BASE, contentJson: SECTIONED });
    expect(value.contentJson).toEqual(SECTIONED);
    expect(value.placeholders).toEqual([
      { type: "field", key: "meeting.venue", sections: ["a"], always: false, decides: [] },
      { type: "field", key: "nominee", sections: [], always: false, decides: ["b"], yesNo: true },
    ]);
    await saveTemplateFieldTypes(user.ctx, { templateId: value.id, fields: [{ key: "nominee", valueType: "boolean", options: [] }] });
    const saved = await updateTemplate(user.ctx, value.id, { ...BASE, contentJson: SECTIONED });
    expect(saved.value.placeholders).toContainEqual({ type: "field", key: "nominee", sections: [], always: false, decides: ["b"], valueType: "boolean", yesNo: true });
  });

  it("refuses a repeat across two sections, naming the place, and leaves the template as it was", async () => {
    const user = await makeVaultUser("template-sections-refuse", GRANTS);
    const { value } = await createTemplate(user.ctx, { ...BASE, contentJson: SECTIONED });
    const crossing = doc(section("a", "{{#each officers as officer}}"), section("b", "{{/each}}"));
    await expect(updateTemplate(user.ctx, value.id, { ...BASE, contentJson: crossing })).rejects.toThrow("In the section “Part a”, the repeat {{#each officers as officer}} does not end.");
    const now = await getTemplate(user.ctx, value.id);
    expect([now.version, now.contentJson]).toEqual([value.version, SECTIONED]);
    await expect(createPartial(user.ctx, { name: "zz-part", category: "OTHER", contentJson: SECTIONED })).rejects.toBeInstanceOf(ValidationError);
  });

  it("previews each combination of ticks, for people of the same workspace who may read templates", async () => {
    const user = await makeVaultUser("template-sections-preview", GRANTS);
    await db.company.create({ data: { workspaceId: user.workspaceId, name: "ZZ UX TEST Kopi Pte. Ltd.", uen: "ZZ2A00001K" } });
    const { value } = await createTemplate(user.ctx, { ...BASE, contentJson: SECTIONED });
    const parts = async (ticks?: Record<string, boolean>) => {
      await renderTemplatePdf(user.ctx, value.id, ticks);
      return ["ZZ opening", "ZZ nominee", "ZZ bank"].map((text) => printed.html.includes(text));
    };
    expect(await parts()).toEqual([true, false, true]);
    expect(await parts({ b: true, c: false })).toEqual([true, true, false]);
    expect(await parts({ a: false, c: false })).toEqual([true, false, false]);
    const other = await makeVaultUser("template-sections-other", GRANTS);
    await expect(renderTemplatePdf(other.ctx, value.id, { b: true })).rejects.toBeInstanceOf(NotFoundError);
    const blind = await makeVaultUser("template-sections-blind", []);
    await expect(renderTemplatePdf(blind.ctx, value.id)).rejects.toBeInstanceOf(PermissionError);
  });

  // Regression: the preview printed what was last published, so a new template came out blank.
  it("previews the text and page of the screen instead, reads them as strictly as a save, and stores nothing", async () => {
    const user = await makeVaultUser("template-sections-screen", GRANTS);
    await db.company.create({ data: { workspaceId: user.workspaceId, name: "ZZ UX TEST Kopi Pte. Ltd.", uen: "ZZ2A00001K" } });
    const { value } = await createTemplate(user.ctx, { ...BASE, contentJson: doc(para("ZZ published")) });
    const onScreen = doc(section("n", "ZZ typed now for {{company.name}}"), section("o", "ZZ off", { use: "on" }));
    await renderTemplatePdf(user.ctx, value.id, { o: false }, { contentJson: onScreen, pageSize: "LETTER" });
    expect(printed.html).toMatch(/ZZ typed now for (?!\{\{)/);
    expect(printed.html).not.toMatch(/ZZ published|ZZ off/);
    for (const wrong of [{ contentJson: undefined, pageSize: "A4" }, { contentJson: onScreen, pageSize: "A0" }, { contentJson: doc({ type: "oakSection", attrs: {}, content: [] }), pageSize: "A4" }]) await expect(renderTemplatePdf(user.ctx, value.id, {}, wrong)).rejects.toBeInstanceOf(ValidationError);
    expect((await getTemplate(user.ctx, value.id)).version).toBe(value.version);
    const other = await makeVaultUser("template-sections-screen-other", GRANTS);
    await expect(renderTemplatePdf(other.ctx, value.id, {}, { contentJson: onScreen, pageSize: "A4" })).rejects.toBeInstanceOf(NotFoundError);
  });

  // Regression: the wording of any section of the library printed for whoever put its name in the text on the screen.
  it("previews of the library only what somebody may read: with no right to it, what the stored template follows, with those inside", async () => {
    const user = await makeVaultUser("template-sections-secret", GRANTS);
    const make = (name: string, text: string) => db.templatePartial.create({ data: { workspaceId: user.workspaceId, name, content: "", contentJson: doc(...text.split("|").map(para)), placeholders: [], category: "OTHER", createdById: user.userId } });
    await make("zz_secret", "ZZ SECRET wording");
    await make("zz_inner", "ZZ INNER wording");
    await make("zz_open", "ZZ OPEN wording|{{> zz_inner}}");
    const { value } = await createTemplate(user.ctx, { ...BASE, contentJson: doc(section("a", "{{> zz_open}}")) });
    const shown = async (ctx: typeof user.ctx, ...names: string[]) => {
      await renderTemplatePdf(ctx, value.id, {}, { contentJson: doc(...names.map((name, i) => section("s" + i, "{{> " + name + "}}"))), pageSize: "A4" });
      return ["SECRET", "OPEN", "INNER"].filter((word) => printed.html.includes("ZZ " + word));
    };
    expect(await shown(user.ctx, "zz_secret", "zz_open")).toEqual(["OPEN", "INNER"]);
    expect(await shown(user.ctx, "zz_secret", "zz_inner")).toEqual(["INNER"]);
    await renderTemplatePdf(user.ctx, value.id);
    expect(printed.html).toMatch(/ZZ OPEN wording.*ZZ INNER wording/s);
    const reader = { ...user.ctx, roleId: (await makeRole(user.workspaceId, [...GRANTS, ["partials", "READ"]])).id };
    expect(await shown(reader, "zz_secret")).toEqual(["SECRET"]);
  });

  it("a blank reads in the PDF preview and in a partial's as in the editor: its name on green, with how its date prints", async () => {
    const user = await makeVaultUser("template-sections-blanks", GRANTS);
    const dates = ["d", "MMMM", "yyyy"].map((date) => ({ type: "text", text: "{{resolutionDate}}", marks: [{ type: "fieldLook", attrs: { date, letterCase: null, paragraphs: false } }] }));
    const content = { type: "doc", content: [{ type: "paragraph", content: dates }] };
    const { value } = await createTemplate(user.ctx, { ...BASE, contentJson: content });
    await renderTemplatePdf(user.ctx, value.id);
    for (const html of [printed.html, await partialPreviewHtml(user.ctx, content)]) {
      expect([...html!.matchAll(/<span style="background:#DCFCE7[^>]*>([^<]*)</g)].map((one) => one[1])).toEqual(["Resolution date (25)", "Resolution date (December)", "Resolution date (2026)"]);
      expect(html).not.toMatch(/\{\{|class="tpl-missing"/);
    }
  });

  it("the ticks the preview starts with are the sections it prints, for the sample company", async () => {
    const user = await makeVaultUser("template-sections-ticks", GRANTS);
    const rule = (field: string, value: string, op: "equals" | "notEquals" = "equals") => ({ use: "off" as const, rule: { field, op, value } });
    const parts = [
      section("code", "ZZ code", rule("company.entityType", "PRIVATE_LIMITED")),
      section("words", "ZZ words", rule("company.entityType", "Private limited")),
      section("not", "ZZ not", rule("company.status", "LIVE", "notEquals")),
      section("asked", "ZZ asked", { ...rule("nominee", "Yes"), use: "on" }),
      section("must", "ZZ must"),
    ];
    const attrs = parts.map((one) => one.attrs);
    await db.company.update({ where: { id: user.company.id }, data: { entityType: "PRIVATE_LIMITED", status: "LIVE" } });
    const decisions = await decidePreviewSections(user.ctx, attrs);
    expect(decisions.map((one) => [one.on, one.by])).toEqual([[true, "rule"], [true, "rule"], [false, "rule"], [true, "default"], [true, "required"]]);
    const { value } = await createTemplate(user.ctx, { ...BASE, contentJson: doc(...parts) });
    await renderTemplatePdf(user.ctx, value.id);
    expect(["ZZ code", "ZZ words", "ZZ not", "ZZ asked", "ZZ must"].map((text) => printed.html.includes(text))).toEqual(decisions.map((one) => one.on));
    // Without any company there is nothing to read, and the page still opens.
    await db.company.update({ where: { id: user.company.id }, data: { deletedAt: new Date() } });
    expect((await decidePreviewSections(user.ctx, attrs)).map((one) => one.on)).toEqual([false, false, false, true, true]);
    const blind = await makeVaultUser("template-sections-ticks-blind", []);
    await expect(decidePreviewSections(blind.ctx, attrs)).rejects.toBeInstanceOf(PermissionError);
  });
});
