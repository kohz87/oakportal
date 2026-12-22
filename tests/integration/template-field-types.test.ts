// @vitest-environment node
import "./load-test-env";
import { afterAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { PermissionError, ValidationError } from "@/lib/errors";
import { readFieldSpecs } from "@/lib/templates/fields/read-field-specs";
import { createTemplate } from "@/server/templates/create-template";
import { printsDirectorsFees } from "@/server/templates/prints-directors-fees";
import { updateTemplate } from "@/server/templates/update-template";
import { saveTemplateFieldTypes } from "@/server/templates/save-template-field-types";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeVaultUser } from "./helpers/make-vault-user";

const GRANTS: [string, "UPDATE" | "READ" | "CREATE"][] = [
  ["templates", "UPDATE"],
  ["templates", "READ"],
  ["templates", "CREATE"],
];
const workspaces: string[] = [];
afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

// A Word template with one stored definition (a reference kind entry and a Word definition) and a body that must not change.
async function wordTemplate(workspaceId: string, userId: string) {
  return db.documentTemplate.create({
    data: {
      workspaceId,
      name: "ZZ UX TEST Word letter",
      category: "OTHER",
      pageSize: "A4",
      content: "<p>Word-format template.</p>",
      contentJson: { oakDoc: { sha256: "zz", fileName: "ZZ.docx", fileSize: 10, storageKey: "zz", schemaVersion: 1 }, oakDocPartials: [] },
      placeholders: [{ key: "custom.agm_time", type: "text", label: "AGM time" }, { key: "custom.agm_venue", type: "text", fieldKind: "x" }],
      createdById: userId,
    },
  });
}

describe("template field types (integration)", () => {
  it("saves types for a Word template, keeps other properties, and writes one audit entry", async () => {
    const user = await makeVaultUser("field-types-word", GRANTS);
    workspaces.push(user.workspaceId);
    const template = await wordTemplate(user.workspaceId, user.userId);
    const result = await saveTemplateFieldTypes(user.ctx, {
      templateId: template.id,
      fields: [{ key: "custom.agm_time", valueType: "time", options: [] }, { key: "custom.venue", valueType: "choice", options: ["Hall", "Room"] }],
    });
    expect(result.version).toBe(template.version + 1);
    const after = await db.documentTemplate.findUniqueOrThrow({ where: { id: template.id } });
    expect(after.content).toBe(template.content);
    expect(after.contentJson).toEqual(template.contentJson);
    expect(after.placeholders).toEqual([
      { key: "custom.agm_time", type: "text", label: "AGM time", valueType: "time" },
      { key: "custom.agm_venue", type: "text", fieldKind: "x" },
      { key: "custom.venue", valueType: "choice", options: ["Hall", "Room"] },
    ]);
    const audit = await db.auditLog.findFirst({ where: { workspaceId: user.workspaceId, action: "TEMPLATE_FIELD_TYPES_UPDATED", resourceId: template.id } });
    expect(audit).not.toBeNull();
  });

  it("refuses without permission and for agents", async () => {
    const reader = await makeVaultUser("field-types-reader", [["templates", "READ"]]);
    workspaces.push(reader.workspaceId);
    const template = await wordTemplate(reader.workspaceId, reader.userId);
    await expect(saveTemplateFieldTypes(reader.ctx, { templateId: template.id, fields: [] })).rejects.toBeInstanceOf(PermissionError);
    const agent = { ...reader.ctx, actor: "agent" as const, channel: "mcp" as const };
    await expect(saveTemplateFieldTypes(agent, { templateId: template.id, fields: [] })).rejects.toBeInstanceOf(PermissionError);
  });

  it("names the one question that holds the financial year, keeps it when the text is saved, and takes it off with Automatic", async () => {
    const user = await makeVaultUser("field-types-year", GRANTS);
    workspaces.push(user.workspaceId);
    const contentJson = { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "{{period_closing}} {{meeting_date}} {{company.directorsFees}}" }] }] };
    const { value } = await createTemplate(user.ctx, { name: "ZZ UX TEST Year", category: "RESOLUTION", pageSize: "A4", contentJson });
    const read = () => db.documentTemplate.findUniqueOrThrow({ where: { id: value.id } });
    const named = async () => readFieldSpecs((await read()).placeholders, ["period_closing", "meeting_date"]).filter((spec) => spec.documentYear).map((spec) => spec.key);
    const fields = ["period_closing", "meeting_date"].map((key) => ({ key, valueType: null, options: [] }));
    const choose = (documentYearKey?: string | null) => saveTemplateFieldTypes(user.ctx, { templateId: value.id, fields, documentYearKey });
    await choose("meeting_date");
    await choose("period_closing");
    expect(await named()).toEqual(["period_closing"]);
    await updateTemplate(user.ctx, value.id, { name: "ZZ UX TEST Year", category: "RESOLUTION", pageSize: "A4", contentJson });
    await choose(undefined);
    expect(await named()).toEqual(["period_closing"]);
    await expect(choose("company.name")).rejects.toBeInstanceOf(ValidationError);
    expect(await printsDirectorsFees(user.ctx, await read())).toBe(true);
    await choose(null);
    expect(await named()).toEqual([]);
  });

  it("refuses a choice with no options", async () => {
    const user = await makeVaultUser("field-types-choice", GRANTS);
    workspaces.push(user.workspaceId);
    const template = await wordTemplate(user.workspaceId, user.userId);
    await expect(saveTemplateFieldTypes(user.ctx, { templateId: template.id, fields: [{ key: "custom.x", valueType: "choice", options: [] }] })).rejects.toBeInstanceOf(ValidationError);
  });

  it("saves who may be picked and a fee's service, and refuses what neither can mean", async () => {
    const user = await makeVaultUser("field-types-people", GRANTS);
    workspaces.push(user.workspaceId);
    const template = await wordTemplate(user.workspaceId, user.userId);
    const save = (valueType: string, options: string[]) => saveTemplateFieldTypes(user.ctx, { templateId: template.id, fields: [{ key: "custom.zz", valueType, options }] });
    await expect(save("person", ["everyone"])).rejects.toThrow("Choose who may be picked");
    await expect(save("fee", ["One", "Two"])).rejects.toThrow("one service only");
    await save("person", ["directors", "contacts"]);
    const after = await db.documentTemplate.findUniqueOrThrow({ where: { id: template.id } });
    expect(after.placeholders).toEqual(expect.arrayContaining([expect.objectContaining({ key: "custom.zz", valueType: "person", options: ["directors", "contacts"] })]));
  });
});
