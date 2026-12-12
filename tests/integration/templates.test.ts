import "./load-test-env";
import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ConflictError, NotFoundError, PermissionError, ValidationError } from "@/lib/errors";
import { db } from "@/lib/db/client";
import { chromePath } from "@/lib/pdf/chrome-path";
import { archiveTemplate } from "@/server/templates/archive-template";
import { countTemplates } from "@/server/templates/count-templates";
import { createPartial } from "@/server/templates/create-partial";
import { createTemplate } from "@/server/templates/create-template";
import { getLetterhead } from "@/server/templates/get-letterhead";
import { getTemplate } from "@/server/templates/get-template";
import { listPresets } from "@/server/templates/list-presets";
import { listTemplates } from "@/server/templates/list-templates";
import { loadPartialMap } from "@/server/templates/load-partial-map";
import { partialUsageCounts } from "@/server/templates/partial-usage";
import { renderTemplatePdf } from "@/server/templates/render-template-pdf";
import { saveLetterhead } from "@/server/templates/save-letterhead";
import { savePreset } from "@/server/templates/save-preset";
import { updatePartial } from "@/server/templates/update-partial";
import { updateTemplate } from "@/server/templates/update-template";
import { makeVaultUser } from "./helpers/make-vault-user";

const GRANTS: [string, "CREATE" | "READ" | "UPDATE" | "DELETE"][] = [
  ["templates", "CREATE"],
  ["templates", "READ"],
  ["templates", "UPDATE"],
  ["templates", "DELETE"],
  ["partials", "CREATE"],
  ["partials", "READ"],
  ["partials", "UPDATE"],
  ["partials", "DELETE"],
];

// Made-up sample wording: a resolution that uses one partial and a company field.
const RESOLUTION_DOC = {
  type: "doc",
  content: [
    { type: "heading", attrs: { level: 1 }, content: [{ type: "text", text: "Resolution of {{company.name}}" }] },
    { type: "paragraph", content: [{ type: "text", text: "{{> scope}}" }] },
  ],
};

const SCOPE_DOC = {
  type: "doc",
  content: [{ type: "paragraph", content: [{ type: "text", text: "The company is registered under UEN {{company.uen}}." }] }],
};

describe("document templates (integration)", () => {
  it("creates, lists, updates and archives a template", async () => {
    const user = await makeVaultUser("templates-crud", GRANTS);
    const created = await createTemplate(user.ctx, { name: "Board resolution", category: "RESOLUTION", pageSize: "A4", contentJson: RESOLUTION_DOC });
    const row = created.value;
    expect(row.content).toContain("{{company.name}}");
    expect(row.placeholders).toEqual([{ type: "field", key: "company.name" }]);
    const listed = await listTemplates(user.ctx, { q: "resolution" });
    expect(listed.map((item) => item.id)).toContain(row.id);
    const updated = await updateTemplate(user.ctx, row.id, { name: "Board resolution", category: "RESOLUTION", pageSize: "A4", contentJson: RESOLUTION_DOC });
    expect(updated.value.version).toBe(2);
    await archiveTemplate(user.ctx, row.id);
    expect((await listTemplates(user.ctx)).map((item) => item.id)).not.toContain(row.id);
    await expect(getTemplate(user.ctx, row.id)).rejects.toBeInstanceOf(NotFoundError);
  });

  it("counts every live template", async () => {
    const user = await makeVaultUser("templates-count", GRANTS);
    const first = await createTemplate(user.ctx, { name: "Board resolution", category: "RESOLUTION", pageSize: "A4" });
    await createTemplate(user.ctx, { name: "Engagement letter", category: "OTHER", pageSize: "A4" });
    await archiveTemplate(user.ctx, first.value.id);
    expect(await countTemplates(user.ctx)).toBe(1);
    const outsider = await makeVaultUser("templates-count-outsider", []);
    await expect(countTemplates(outsider.ctx)).rejects.toBeInstanceOf(PermissionError);
  });

  it("refuses to save a Word template from Oakcloud and leaves it as it was", async () => {
    const user = await makeVaultUser("templates-word", GRANTS);
    const oakDoc = { oakDoc: { sha256: "abc", fileName: "Resolution.docx", fileSize: 1000, storageKey: "ws/templates/oakdoc/assets/1", schemaVersion: 1 }, oakDocPartials: [] };
    const notice = '<p data-oakdoc-template="true">Word-format template. Open it in Word to edit.</p>';
    const word = await db.documentTemplate.create({
      data: { workspaceId: user.workspaceId, name: "Imported letter", category: "OTHER", pageSize: "A4", content: notice, contentJson: oakDoc, placeholders: [], createdById: user.userId },
    });
    const input = { name: "Imported letter", category: "OTHER", pageSize: "A4" } as const;
    await expect(updateTemplate(user.ctx, word.id, input)).rejects.toThrow("Word templates can't be edited here. Replace the Word file instead.");
    await expect(updateTemplate(user.ctx, word.id, { ...input, contentJson: RESOLUTION_DOC })).rejects.toBeInstanceOf(ValidationError);
    const after = await db.documentTemplate.findUniqueOrThrow({ where: { id: word.id } });
    expect(after.contentJson).toEqual(oakDoc);
    expect(after.content).toBe(notice);
    expect(after.version).toBe(word.version);
    // The PDF preview route renders editor content, so it refuses a Word template too, before it starts a browser.
    await expect(renderTemplatePdf(user.ctx, word.id)).rejects.toThrow("Word templates can't be previewed as a PDF here.");
  });

  it("refuses agents and rejects invalid input", async () => {
    const user = await makeVaultUser("templates-guards", GRANTS);
    const agent = { ...user.ctx, actor: "agent" as const, channel: "mcp" as const };
    await expect(createTemplate(agent, { name: "Agent draft", category: "OTHER", pageSize: "A4" })).rejects.toBeInstanceOf(PermissionError);
    await expect(createTemplate(user.ctx, { name: "", category: "OTHER", pageSize: "A4" })).rejects.toBeInstanceOf(ValidationError);
  });

  it("keeps partial names unique and counts the templates that use them", async () => {
    const user = await makeVaultUser("templates-partials", GRANTS);
    const partial = await createPartial(user.ctx, { name: "scope", category: "AGREEMENT", displayName: "Scope of work", contentJson: SCOPE_DOC });
    await expect(createPartial(user.ctx, { name: "scope", category: "OTHER" })).rejects.toBeInstanceOf(ConflictError);
    await createTemplate(user.ctx, { name: "Services agreement", category: "CONTRACT", pageSize: "A4", contentJson: RESOLUTION_DOC });
    expect((await partialUsageCounts(user.ctx)).get("scope")).toBe(1);
    await expect(updatePartial(user.ctx, partial.value.id, { name: "scope-renamed", category: "AGREEMENT", contentJson: SCOPE_DOC })).rejects.toBeInstanceOf(ConflictError);
    expect((await loadPartialMap(user.ctx, ["scope"])).get("scope")).toBeDefined();
    const saved = await updatePartial(user.ctx, partial.value.id, { name: "scope", category: "AGREEMENT", displayName: "Scope of work", contentJson: SCOPE_DOC });
    expect(saved.value.version).toBe(2);
  });

  it("saves the letterhead without script and stores presets in order", async () => {
    const user = await makeVaultUser("templates-letterhead", GRANTS);
    await saveLetterhead(user.ctx, {
      headerHtml: '<p onclick="steal()">Oaktree</p><script>bad()</script>',
      footerHtml: null,
      pageMargins: { top: 25, right: 20, bottom: 25, left: 20 },
      isEnabled: true,
    });
    const letterhead = await getLetterhead(user.ctx);
    expect(letterhead?.headerHtml).toBe("<p>Oaktree</p>");
    const template = await createTemplate(user.ctx, { name: "AGM notice", category: "NOTICE", pageSize: "A4" });
    await savePreset(user.ctx, { name: "AGM pack", templateIds: [template.value.id] });
    const presets = await listPresets(user.ctx);
    expect(presets[0]?.templateIds).toEqual([template.value.id]);
  });

  it.runIf(existsSync(chromePath()))("renders a template to PDF with the sample company", async () => {
    const user = await makeVaultUser("templates-pdf", GRANTS);
    const template = await createTemplate(user.ctx, { name: "Board resolution", category: "RESOLUTION", pageSize: "A4", contentJson: RESOLUTION_DOC });
    const pdf = await renderTemplatePdf(user.ctx, template.value.id);
    expect(new TextDecoder().decode(pdf.bytes.slice(0, 5))).toBe("%PDF-");
  }, 120000);
});
