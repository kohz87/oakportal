import "./load-test-env";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ValidationError, NotFoundError, PermissionError } from "@/lib/errors";
import { createPartial } from "@/server/templates/create-partial";
import { createTemplate } from "@/server/templates/create-template";
import { getTemplate } from "@/server/templates/get-template";
import { renderTemplatePdf } from "@/server/templates/render-template-pdf";
import { saveTemplateFieldTypes } from "@/server/templates/save-template-field-types";
import { updateTemplate } from "@/server/templates/update-template";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import { db } from "@/lib/db/client";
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
      { type: "field", key: "nominee", sections: [], always: false, decides: ["b"] },
    ]);
    await saveTemplateFieldTypes(user.ctx, { templateId: value.id, fields: [{ key: "nominee", valueType: "boolean", options: [] }] });
    const saved = await updateTemplate(user.ctx, value.id, { ...BASE, contentJson: SECTIONED });
    expect(saved.value.placeholders).toContainEqual({ type: "field", key: "nominee", sections: [], always: false, decides: ["b"], valueType: "boolean" });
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
});
