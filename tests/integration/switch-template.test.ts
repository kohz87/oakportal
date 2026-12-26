import "./load-test-env";
import { createHash } from "node:crypto";
import { afterAll, describe, expect, it, vi } from "vitest";
import type { AutomationStatus, PermissionAction } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { ConflictError, NotFoundError, PermissionError } from "@/lib/errors";
import { getStorageProvider } from "@/lib/storage/get-storage-provider";
import type { TemplateSwitchPlan } from "@/lib/templates/switch/template-switch-types";
import { listAgreementFormOptions } from "@/server/agreements/list-agreement-form-options";
import { generateBatchItem } from "@/server/generation/generate-batch-item";
import { startGenerationBatch } from "@/server/generation/start-generation-batch";
import { findReplacedWordTemplates } from "@/server/recycle-bin/find-replaced-word-templates";
import { restoreTemplate } from "@/server/recycle-bin/restore-template";
import { archiveTemplate } from "@/server/templates/archive-template";
import { convertWordTemplate } from "@/server/templates/convert-word/convert-word-template";
import { duplicateTemplate } from "@/server/templates/duplicate-template";
import { replaceWordTemplateFile } from "@/server/templates/replace-word-template-file";
import { savePreset } from "@/server/templates/save-preset";
import { planTemplateSwitch } from "@/server/templates/switch/plan-template-switch";
import { switchTemplate } from "@/server/templates/switch/switch-template";
import { updateTemplate } from "@/server/templates/update-template";
import { wordSample } from "../helpers/word-sample";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeAutomation } from "./helpers/make-automation";
import { makeVaultUser } from "./helpers/make-vault-user";

vi.mock("@/lib/pdf/convert-docx-to-pdf", () => ({ convertDocxToPdf: async () => ({ kind: "unavailable" }) }));

const W = wordSample();
const GRANTS: [string, PermissionAction][] = [
  ["templates", "CREATE"], ["templates", "READ"], ["templates", "UPDATE"], ["templates", "DELETE"], ["automations", "READ"], ["billing", "READ"], ["companies", "READ"],
  ["generation", "CREATE"], ["generation", "READ"], ["generation", "UPDATE"], ["vault", "CREATE"], ["vault", "READ"],
];
// One sentence has a condition inside it, which cannot carry over and is reported.
const BODY = W.text("Always") + W.p(W.run("Paid ") + W.when("fees", W.run("in full")) + W.field("company.name") + W.field("custom.fees"));
const file = await W.file(BODY, { fees: { field: "custom.fees", operator: "truthy" } });
const letterFile = await W.file(W.p(W.field("company.name")) + W.control("agreement.serviceSections", W.text("Services")));

describe("switching a template on and off", () => {
  const created: string[] = [];
  afterAll(async () => {
    for (const id of created) await deleteTestWorkspace(db, id);
  });
  type User = Awaited<ReturnType<typeof makeVaultUser>>;
  const person = async (label: string, grants = GRANTS) => {
    const user = await makeVaultUser(label, grants);
    created.push(user.workspaceId);
    return user;
  };
  const wordTemplate = async (user: User, bytes = file, category: "LETTER" | "CONTRACT" = "LETTER") => {
    const storageKey = user.workspaceId + "/templates/oakdoc/" + Math.random().toString(36).slice(2) + ".docx";
    await getStorageProvider().put(storageKey, bytes);
    const oakDoc = { storageKey, sha256: createHash("sha256").update(bytes).digest("hex"), fileName: "ZZ.docx", fileSize: bytes.byteLength, fieldTags: ["company.name", "custom.fees"], unsupportedTags: [], schemaVersion: 1 };
    return db.documentTemplate.create({ data: { workspaceId: user.workspaceId, name: "ZZ UX TEST Word", category, content: "", contentJson: { oakDoc, oakDocPartials: [] }, placeholders: [{ key: "custom.fees" }], createdById: user.userId } });
  };
  const pair = async (user: User) => {
    const word = await wordTemplate(user);
    return { word, made: await convertWordTemplate(user.ctx, word.id) };
  };
  const automation = async (user: User, templateId: string, status: AutomationStatus = "ENABLED", values: Record<string, string> = { "custom.fees": "const:100" }) => {
    const row = await makeAutomation({ workspaceId: user.workspaceId, ownerId: user.userId, trigger: "COMPANY_CREATED", status });
    const step = await db.automationStep.create({ data: { workspaceId: user.workspaceId, automationId: row.id, position: 0, actionType: "PREPARE_DOCUMENT", config: { templateIds: [templateId], values } } });
    return { ...row, step };
  };
  const press = async (user: User, templateId: string) => {
    const { plan } = await planTemplateSwitch(user.ctx, templateId);
    return { plan, result: await switchTemplate(user.ctx, { templateId, stamp: plan.stamp }) };
  };
  const names = (plan: TemplateSwitchPlan) => ({ kind: plan.kind, presets: plan.presets, automations: plan.automations.map((one) => one.name), stops: plan.stops });
  const active = async (id: string) => (await db.documentTemplate.findUniqueOrThrow({ where: { id } })).isActive;
  // Every link of the workspace, with its place, as stored.
  const links = async (user: User) => ({
    presets: await db.documentTemplatePresetItem.findMany({ where: { workspaceId: user.workspaceId }, orderBy: [{ presetId: "asc" }, { displayOrder: "asc" }] }),
    steps: await db.automationStep.findMany({ where: { workspaceId: user.workspaceId }, orderBy: { id: "asc" } }),
  });

  it("moves presets and automation steps to the new template and back to exactly where they were", async () => {
    const user = await person("switch-links");
    const { word, made } = await pair(user);
    const other = await db.documentTemplate.create({ data: { workspaceId: user.workspaceId, name: "ZZ other", content: "<p>x</p>", createdById: user.userId } });
    await savePreset(user.ctx, { name: "ZZ pack", templateIds: [other.id, word.id] });
    await savePreset(user.ctx, { name: "ZZ both", templateIds: [word.id, made.id] });
    await savePreset(user.ctx, { name: "ZZ early", templateIds: [made.id] });
    const on = await automation(user, word.id);
    const paused = await automation(user, word.id, "PAUSED", {});
    const early = await automation(user, made.id, "DRAFT");
    const before = await links(user);

    const { plan, result } = await press(user, made.id);
    expect(plan).toMatchObject({ kind: "use", name: made.name, otherName: "ZZ UX TEST Word", presets: ["ZZ pack"], stops: [] });
    expect(plan.automations.map((one) => [one.name, one.on, one.problems.length]).sort()).toEqual([[on.name, true, 0], [paused.name, false, 1]].sort());
    // What the conversion reported is part of what is shown.
    expect(plan.report!.notes.map((note) => note.code)).toEqual(["condition-sentence"]);
    expect(plan.report!.notes[0]!.what).toContain("It always prints now.");
    expect(result).toEqual({ kind: "use", version: 2 });
    expect([await active(word.id), await active(made.id)]).toEqual([false, true]);
    const during = await links(user);
    expect(during.presets.map((one) => one.templateId).sort()).toEqual([other.id, made.id, word.id, made.id, made.id].sort());
    expect(during.steps.map((one) => (one.config as { templateIds: string[] }).templateIds[0])).toEqual([made.id, made.id, made.id]);
    expect((await db.automation.findUniqueOrThrow({ where: { id: on.id } })).revision).toBe(2);
    const kept = await db.documentTemplateVersion.findFirstOrThrow({ where: { templateId: made.id, version: 2 } });
    expect(kept.reason).toBe("switched_on");

    // From the Word template's page, or the new one's: the same way back.
    expect((await planTemplateSwitch(user.ctx, made.id)).plan.kind).toBe("back");
    const back = await press(user, word.id);
    expect(back.plan).toMatchObject({ kind: "back", name: "ZZ UX TEST Word", otherName: made.name, report: null });
    expect(await links(user)).toEqual(before);
    expect([await active(word.id), await active(made.id)]).toEqual([true, false]);
    expect((await db.automationStep.findUniqueOrThrow({ where: { id: early.step.id } })).config).toEqual(early.step.config);

    const audit = await db.auditLog.findMany({ where: { workspaceId: user.workspaceId, action: { startsWith: "TEMPLATE_SWITCHED" } }, orderBy: { at: "asc" } });
    expect(audit.map((entry) => entry.action)).toEqual(["TEMPLATE_SWITCHED", "TEMPLATE_SWITCHED_BACK"]);
    expect(audit[0]!.after).toMatchObject({ on: made.id });
    expect((audit[0]!.after as { automationIds: string[] }).automationIds.sort()).toEqual([on.id, paused.id].sort());
  });

  it("takes along what was linked after the switch, and an early link that has been turned on since", async () => {
    const user = await person("switch-later");
    const { word, made } = await pair(user);
    const early = await automation(user, made.id, "DRAFT");
    await press(user, made.id);
    await savePreset(user.ctx, { name: "ZZ new", templateIds: [made.id] });
    await db.automation.update({ where: { id: early.id }, data: { status: "ENABLED" } });
    const back = await press(user, made.id);
    expect(names(back.plan)).toEqual({ kind: "back", presets: ["ZZ new"], automations: [early.name], stops: [] });
    const after = await links(user);
    expect(after.presets[0]!.templateId).toBe(word.id);
    expect(after.steps[0]!.config).toEqual({ templateIds: [word.id], values: { "custom.fees": "const:100" } });
  });

  it("an automation that is on with a question it does not answer stops the switch; paused, it moves and says what it needs", async () => {
    const user = await person("switch-stop");
    const { word, made } = await pair(user);
    const row = await db.documentTemplate.findUniqueOrThrow({ where: { id: made.id } });
    const doc = row.contentJson as { type: "doc"; content: unknown[] };
    await updateTemplate(user.ctx, made.id, { name: row.name, category: "LETTER", pageSize: "A4", contentJson: { ...doc, content: [...doc.content, { type: "paragraph", content: [{ type: "text", text: "{{custom.newly_asked}}" }] }] } });
    const on = await automation(user, word.id);
    const { plan } = await planTemplateSwitch(user.ctx, made.id);
    expect(plan.automations[0]!.problems.join(" ")).toContain("custom.newly_asked");
    expect(plan.stops).toEqual(["1 automation that is on does not fit this template. Pause it first, or change the questions in the template."]);
    await expect(switchTemplate(user.ctx, { templateId: made.id, stamp: plan.stamp })).rejects.toThrow("Pause it first");
    expect([await active(word.id), await active(made.id)]).toEqual([true, false]);
    expect((await db.automationStep.findUniqueOrThrow({ where: { id: on.step.id } })).config).toEqual(on.step.config);

    await db.automation.update({ where: { id: on.id }, data: { status: "PAUSED" } });
    // The dialog that was open is out of date now.
    await expect(switchTemplate(user.ctx, { templateId: made.id, stamp: plan.stamp })).rejects.toBeInstanceOf(ConflictError);
    expect((await press(user, made.id)).plan.stops).toEqual([]);
    expect(await active(made.id)).toBe(true);
  });

  it("refuses what the dialog did not show, and of two at once only one goes through", async () => {
    const user = await person("switch-stamp");
    const { word, made } = await pair(user);
    const { plan } = await planTemplateSwitch(user.ctx, made.id);
    await savePreset(user.ctx, { name: "ZZ meanwhile", templateIds: [word.id] });
    await expect(switchTemplate(user.ctx, { templateId: made.id, stamp: plan.stamp })).rejects.toBeInstanceOf(ConflictError);
    expect(await active(made.id)).toBe(false);
    const { plan: fresh } = await planTemplateSwitch(user.ctx, made.id);
    const both = await Promise.allSettled([1, 2].map(() => switchTemplate(user.ctx, { templateId: made.id, stamp: fresh.stamp })));
    expect(both.map((one) => one.status).sort()).toEqual(["fulfilled", "rejected"]);
    expect(await db.documentTemplateVersion.count({ where: { templateId: made.id, reason: "switched_on" } })).toBe(1);
  });

  it("replaces the version that is on by a newer one of the same Word template in one press, and either goes back to the Word template", async () => {
    const user = await person("switch-replace");
    const { word, made } = await pair(user);
    await savePreset(user.ctx, { name: "ZZ pack", templateIds: [word.id] });
    await savePreset(user.ctx, { name: "ZZ early", templateIds: [made.id] });
    const used = await automation(user, word.id);
    const before = await links(user);
    await press(user, made.id);
    const second = await convertWordTemplate(user.ctx, word.id);
    const { plan, result } = await press(user, second.id);
    expect(plan).toMatchObject({ kind: "replace", name: second.name, otherName: made.name, stops: [] });
    expect([[...plan.presets].sort(), plan.automations.map((one) => one.name)]).toEqual([["ZZ early", "ZZ pack"], [used.name]]);
    expect(plan.report).not.toBeNull();
    expect(result).toEqual({ kind: "replace", version: 2 });
    expect([await active(word.id), await active(made.id), await active(second.id)]).toEqual([false, false, true]);
    const now = await links(user);
    expect([now.presets.map((one) => one.templateId), now.steps.map((one) => (one.config as { templateIds: string[] }).templateIds)]).toEqual([[second.id, second.id], [[second.id]]]);
    expect((await db.documentTemplateVersion.findFirstOrThrow({ where: { templateId: second.id, version: 2 } })).details).toMatchObject({ wordTemplateId: word.id });
    const said = await db.auditLog.findFirstOrThrow({ where: { workspaceId: user.workspaceId, action: "TEMPLATE_VERSION_REPLACED" } });
    expect(said).toMatchObject({ resourceId: second.id, before: { on: made.id }, after: { on: second.id, automationIds: [used.id], wordTemplateId: word.id } });
    // The version it replaced is no Word template: the nightly clean-up of the bin keeps the Word template only.
    expect([...(await findReplacedWordTemplates(user.ctx))]).toEqual([word.id]);

    // The other way round it is the same press, and what was never the Word template's does not go to it.
    expect((await press(user, made.id)).plan.kind).toBe("replace");
    await press(user, second.id);
    expect((await press(user, word.id)).plan).toMatchObject({ kind: "back", otherName: second.name, presets: ["ZZ pack"] });
    const after = await links(user);
    expect(after.steps.map((one) => one.config)).toEqual(before.steps.map((one) => one.config));
    expect(after.presets.map((one) => one.templateId).sort()).toEqual([word.id, second.id].sort());
    expect([await active(word.id), await active(made.id), await active(second.id)]).toEqual([true, false, false]);
  });

  it.each(["in the recycle bin", "deleted for good"])("replaces the older version also when the Word template is %s, so that never two are on", async (where) => {
    const user = await person("switch-replace-gone");
    const { word, made } = await pair(user);
    const second = await convertWordTemplate(user.ctx, word.id);
    await press(user, made.id);
    if (where === "deleted for good") await db.documentTemplate.delete({ where: { id: word.id } });
    else await archiveTemplate(user.ctx, word.id);
    const { stamp } = (await planTemplateSwitch(user.ctx, second.id)).plan;
    const both = await Promise.allSettled([1, 2].map(() => switchTemplate(user.ctx, { templateId: second.id, stamp })));
    expect(both.map((one) => one.status).sort()).toEqual(["fulfilled", "rejected"]);
    expect([await active(made.id), await active(second.id)]).toEqual([false, true]);
  });

  it("lets an agreement's letter take its Word template's place too", async () => {
    const user = await person("switch-rival");
    const letter = await wordTemplate(user, letterFile, "CONTRACT");
    const madeLetter = await convertWordTemplate(user.ctx, letter.id);
    const offered = async () => (await listAgreementFormOptions(user.ctx, user.company.id)).templates.map((one) => one.id).filter((id) => id === letter.id || id === madeLetter.id);
    expect(await offered()).toEqual([letter.id]);
    // One made before templates could hold these parts still asks for them as fields: it stays off.
    const placeholders = (await db.documentTemplate.findUniqueOrThrow({ where: { id: madeLetter.id } })).placeholders;
    await db.documentTemplate.update({ where: { id: madeLetter.id }, data: { placeholders: [{ key: "agreement.serviceSections" }] } });
    const { plan: old } = await planTemplateSwitch(user.ctx, madeLetter.id);
    expect(old.stops[0]).toContain("Make a new Oakportal version");
    await expect(switchTemplate(user.ctx, { templateId: madeLetter.id, stamp: old.stamp })).rejects.toThrow("Make a new Oakportal version");
    expect(await offered()).toEqual([letter.id]);

    await db.documentTemplate.update({ where: { id: madeLetter.id }, data: { placeholders: placeholders ?? [] } });
    expect((await press(user, madeLetter.id)).plan.stops).toEqual([]);
    // New agreement offers the one that is on.
    expect(await offered()).toEqual([madeLetter.id]);
  });

  it("turns a copy on and off on its own, showing who uses it and the report of the template it was copied from", async () => {
    const user = await person("switch-copy");
    const { word, made } = await pair(user);
    const copy = await duplicateTemplate(user.ctx, made.id);
    expect(await active(copy.id)).toBe(false);
    const on = await press(user, copy.id);
    expect(on.plan).toMatchObject({ kind: "on", otherName: null });
    expect(on.plan.report!.notes).toHaveLength(1);
    expect(on.result.version).toBeNull();
    expect([await active(copy.id), await active(word.id), await active(made.id)]).toEqual([true, true, false]);
    await savePreset(user.ctx, { name: "ZZ copy pack", templateIds: [copy.id] });
    const used = await automation(user, copy.id);
    const before = await links(user);
    const off = await press(user, copy.id);
    expect(names(off.plan)).toEqual({ kind: "off", presets: ["ZZ copy pack"], automations: [used.name], stops: [] });
    expect(await active(copy.id)).toBe(false);
    expect(await links(user)).toEqual(before);
  });

  it("is for people who may change templates, in their own workspace, and names automations only to those who may see them", async () => {
    const user = await person("switch-guard");
    const { word, made } = await pair(user);
    const outsider = await person("switch-outsider");
    const reader = await person("switch-reader", [["templates", "READ"], ["templates", "CREATE"]]);
    const readers = await pair(reader);
    const { stamp } = (await planTemplateSwitch(user.ctx, made.id)).plan;
    await expect(planTemplateSwitch(outsider.ctx, made.id)).rejects.toBeInstanceOf(NotFoundError);
    await expect(switchTemplate(outsider.ctx, { templateId: made.id, stamp })).rejects.toBeInstanceOf(NotFoundError);
    await expect(planTemplateSwitch(reader.ctx, readers.made.id)).rejects.toBeInstanceOf(PermissionError);
    await expect(switchTemplate({ ...user.ctx, actor: "agent", channel: "mcp" }, { templateId: made.id, stamp })).rejects.toBeInstanceOf(PermissionError);
    expect(await active(made.id)).toBe(false);
    const editor = await person("switch-editor", GRANTS.filter(([resource]) => resource !== "automations"));
    const theirs = await pair(editor);
    await automation(editor, theirs.word.id);
    const { plan } = await planTemplateSwitch(editor.ctx, theirs.made.id);
    expect(plan.automations).toMatchObject([{ name: null, on: true, problems: [] }]);
    expect(await active(word.id)).toBe(true);
  });

  it("a batch already started still renders, a new one is refused, and an open run is counted", async () => {
    const user = await person("switch-batch");
    const { word, made } = await pair(user);
    const start = (templateId: string) => startGenerationBatch(user.ctx, { templateIds: [templateId], companyIds: [user.company.id], masterValues: { "custom.fees": "100" } });
    const started = await start(word.id);
    const used = await automation(user, word.id);
    const event = await db.automationEvent.create({ data: { workspaceId: user.workspaceId, trigger: "COMPANY_CREATED", eventKey: "company:zz", subjectId: user.company.id, actorType: "PERSON", actorName: "ZZ" } });
    const definition = { revision: 1, conditions: {}, steps: [{ position: 0, actionType: "PREPARE_DOCUMENT", config: used.step.config }], skipReason: null };
    const run = await db.automationRun.create({ data: { workspaceId: user.workspaceId, automationId: used.id, eventId: event.id, automationRevision: 1, definition, facts: {} } });
    await db.automationStepRun.create({ data: { workspaceId: user.workspaceId, runId: run.id, position: 0, actionType: "PREPARE_DOCUMENT", effectKey: "zz" + run.id.slice(0, 30) } });
    expect((await press(user, made.id)).plan.runs).toBe(1);
    await expect(start(word.id)).rejects.toThrow("ZZ UX TEST Word is turned off");
    const item = await generateBatchItem(user.ctx, { batchId: started.batchId, itemId: started.items[0]!.itemId });
    expect(item).toMatchObject({ status: "GENERATED" });
  });

  it("takes no new Word file while the template is off, and one again once it is back", async () => {
    const user = await person("switch-file");
    const { word, made } = await pair(user);
    const replace = () => replaceWordTemplateFile(user.ctx, { templateId: word.id, fileName: "ZZ new.docx", bytes: file });
    await press(user, made.id);
    const files = await db.storedFile.count({ where: { workspaceId: user.workspaceId } });
    await expect(replace()).rejects.toThrow("turned off");
    expect(await db.storedFile.count({ where: { workspaceId: user.workspaceId } })).toBe(files);
    await press(user, word.id);
    await expect(replace()).resolves.toMatchObject({ version: 2 });
  });

  it("a template that was off comes back from the recycle bin off, so none is on without the dialog", async () => {
    const user = await person("switch-bin");
    const { word, made } = await pair(user);
    for (const id of [word.id, made.id]) {
      const was = await active(id);
      await archiveTemplate(user.ctx, id);
      await restoreTemplate(user.ctx, { id });
      expect(await active(id)).toBe(was);
    }
  });
});
