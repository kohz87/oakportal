import "./load-test-env";
import { afterAll, describe, expect, it, vi } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { saveWizardDraft } from "@/server/generation/drafts/save-wizard-draft";
import { startGenerationBatch } from "@/server/generation/start-generation-batch";
import { restoreTemplate } from "@/server/recycle-bin/restore-template";
import { savePreset } from "@/server/templates/save-preset";
import { planTemplateSwitch } from "@/server/templates/switch/plan-template-switch";
import { switchTemplate } from "@/server/templates/switch/switch-template";
import type { PrintResult } from "@/lib/templates/oak-doc/to-tiptap/print-comparison-schema";
import { convertReportText } from "../../scripts/migration/convert-word/convert-report-text";
import type { ConvertStep } from "../../scripts/migration/convert-word/convert-report-types";
import { parseConvertArgs } from "../../scripts/migration/convert-word/parse-convert-args";
import { runConvertStep, type ConvertOptions } from "../../scripts/migration/convert-word/run-convert-step";
import { staffCtx } from "../../scripts/migration/convert-word/staff-ctx";
import { wordSample } from "../helpers/word-sample";
import { samePrint } from "../helpers/same-print";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeAutomation } from "./helpers/make-automation";
import { makeVaultUser } from "./helpers/make-vault-user";
import { storeWordTemplate } from "./helpers/store-word-template";

// Something outside the program breaks at the conversion with this number.
const mocks = vi.hoisted(() => ({ calls: 0, stopAt: 0, print: null as PrintResult | null }));
// The two prints are not made here (tests/scripts/convert-word-prints-equal.test.ts does that): what the comparison finds is told.
vi.mock("../../scripts/migration/convert-word/compare-print", async (original) => {
  const real = await original<typeof import("../../scripts/migration/convert-word/compare-print")>();
  return { comparePrint: (...args: Parameters<typeof real.comparePrint>) => (mocks.print ? Promise.resolve(mocks.print) : real.comparePrint(...args)) };
});
vi.mock("@/server/templates/convert-word/convert-word-template", async (original) => {
  const real = await original<typeof import("@/server/templates/convert-word/convert-word-template")>();
  const convertWordTemplate: typeof real.convertWordTemplate = async (...args) => {
    if (++mocks.calls === mocks.stopAt) throw new Error("ZZ power cut");
    return real.convertWordTemplate(...args);
  };
  return { ...real, convertWordTemplate };
});

const W = wordSample();
const GRANTS: [string, PermissionAction][] = [
  ["templates", "CREATE"], ["templates", "READ"], ["templates", "UPDATE"], ["templates", "DELETE"], ["automations", "READ"], ["companies", "READ"],
  ["generation", "CREATE"], ["generation", "READ"], ["generation", "UPDATE"],
];
type User = Awaited<ReturnType<typeof makeVaultUser>>;

describe("the script that moves Word templates to Oakportal versions", () => {
  const created: string[] = [];
  mocks.print = samePrint();
  afterAll(async () => {
    for (const id of created) await deleteTestWorkspace(db, id);
  });
  const person = async (label: string, grants = GRANTS) => {
    const user = await makeVaultUser(label, grants);
    created.push(user.workspaceId);
    return user;
  };
  const wordTemplate = (user: User, name?: string, bytes?: Uint8Array) => storeWordTemplate(user, { name, bytes });
  const holding = async () => W.file(W.p(W.run("Paid ") + W.when("fees", W.run("in full")) + W.field("company.name")), { fees: { field: "custom.fees", operator: "truthy" } });
  const run = async (user: User, step: ConvertStep, options?: ConvertOptions) => runConvertStep(await staffCtx(user.workspaceId, user.userId), step, { ...(step === "apply" ? { comparePrint: true } : {}), ...options });
  const outcomes = async (user: User, step: ConvertStep) => (await run(user, step)).entries.map((entry) => [entry.outcome, ...entry.codes]);
  // Everything the script may change, as stored.
  const stored = async (user: User) => {
    const where = { workspaceId: user.workspaceId };
    return [await db.documentTemplate.findMany({ where, orderBy: { id: "asc" } }), await db.documentTemplateVersion.count({ where }), await db.auditLog.count({ where })];
  };

  it("a dry run changes nothing and says counts and codes only", async () => {
    const user = await person("script-dry");
    await wordTemplate(user);
    await wordTemplate(user, "ZZ held", await holding());
    const lost = await wordTemplate(user);
    const { oakDoc } = lost.contentJson as { oakDoc: object };
    await db.documentTemplate.update({ where: { id: lost.id }, data: { contentJson: { oakDoc: { ...oakDoc, storageKey: user.workspaceId + "/templates/oakdoc/nope.docx" } } } });
    await db.documentTemplate.create({ data: { workspaceId: user.workspaceId, name: "ZZ not Word", content: "<p>x</p>", createdById: user.userId } });
    const before = await stored(user);
    const report = await run(user, "dry-run");
    expect(await stored(user)).toEqual(before);
    expect(report.entries.map((entry) => [entry.outcome, ...entry.codes])).toEqual([["TO_CONVERT"], ["TO_CONVERT", "MISSING_PARTS", "WORDS_DIFFER"], ["TO_CONVERT", "WORD_FILE_MISSING"]]);
    expect(report.entries[1]!.notes).toEqual(["missing condition-sentence"]);
    expect(report.entries[1]!.differs).toEqual([expect.stringMatching(/^The words differ in \d+ places?/), "A condition inside a sentence is gone: its text always prints."]);
    const text = convertReportText(report);
    expect(text).toContain("dry-run: 3 Word templates");
    expect(text).toContain("3 without an Oakportal version");
    expect(text + JSON.stringify(report)).not.toMatch(/secret|ZZ/);
  });

  it("converts, switches and removes, each once, however often it is run", async () => {
    const user = await person("script-steps");
    const word = await wordTemplate(user);
    const held = await wordTemplate(user, "ZZ held", await holding());
    await savePreset(user.ctx, { name: "ZZ pack", templateIds: [word.id] });
    // Out of turn there is nothing to do.
    expect((await outcomes(user, "switch")).map(([outcome]) => outcome)).toEqual(["TO_CONVERT", "TO_CONVERT"]);
    expect((await outcomes(user, "remove")).map(([outcome]) => outcome)).toEqual(["TO_CONVERT", "TO_CONVERT"]);

    const applied = await run(user, "apply");
    expect(applied.entries.map((entry) => entry.outcome)).toEqual(["CONVERTED", "CONVERTED"]);
    const madeId = applied.entries[0]!.madeTemplateId!;
    expect(await db.documentTemplate.findUniqueOrThrow({ where: { id: madeId } })).toMatchObject({ isActive: false, createdById: user.userId, version: 1 });
    // The audit trail names the person.
    expect(await db.auditLog.findFirstOrThrow({ where: { resourceId: madeId, action: "TEMPLATE_CONVERTED" } })).toMatchObject({ actorId: user.userId, actorName: "Mei Ling Tan" });
    const converted = await stored(user);
    expect((await outcomes(user, "apply")).map(([outcome]) => outcome)).toEqual(["TO_SWITCH", "HELD"]);
    expect(await stored(user)).toEqual(converted);

    expect((await outcomes(user, "switch")).map(([outcome]) => outcome)).toEqual(["SWITCHED", "HELD"]);
    expect(await db.documentTemplate.findMany({ where: { workspaceId: user.workspaceId, isActive: true }, orderBy: { id: "asc" }, select: { id: true } })).toEqual([held.id, madeId].sort().map((id) => ({ id })));
    expect((await db.documentTemplatePresetItem.findFirstOrThrow({ where: { workspaceId: user.workspaceId } })).templateId).toBe(madeId);
    const switched = await stored(user);
    expect((await outcomes(user, "switch"))[0]).toEqual(["REPLACED"]);
    expect(await stored(user)).toEqual(switched);

    expect((await outcomes(user, "remove")).map(([outcome]) => outcome)).toEqual(["REMOVED", "HELD"]);
    expect((await db.documentTemplate.findUniqueOrThrow({ where: { id: word.id } })).deletedAt).not.toBeNull();
    const removed = await stored(user);
    expect((await outcomes(user, "remove")).map(([outcome]) => outcome)).toEqual(["HELD"]);
    expect(await stored(user)).toEqual(removed);
    // It comes back turned off, with the way back to it.
    await restoreTemplate(user.ctx, { id: word.id });
    expect((await db.documentTemplate.findUniqueOrThrow({ where: { id: word.id } })).isActive).toBe(false);
    expect((await planTemplateSwitch(user.ctx, word.id)).plan.kind).toBe("back");
  });

  it("leaves a version somebody changed or went back from, and makes a new one when the Word file is another", async () => {
    const user = await person("script-held");
    const changed = await wordTemplate(user);
    const back = await wordTemplate(user);
    const off = await wordTemplate(user);
    const report = await run(user, "apply");
    const madeOf = (id: string) => report.entries.find((entry) => entry.wordTemplateId === id)!.madeTemplateId!;
    await db.documentTemplate.update({ where: { id: madeOf(changed.id) }, data: { version: 2 } });
    for (const id of [madeOf(back.id), back.id]) await switchTemplate(user.ctx, { templateId: id, stamp: (await planTemplateSwitch(user.ctx, id)).plan.stamp });
    await db.documentTemplate.update({ where: { id: off.id }, data: { isActive: false } });
    expect(await outcomes(user, "switch")).toEqual([["HELD", "CHANGED_SINCE_CONVERTED"], ["HELD", "WENT_BACK_TO_WORD"], ["HELD", "WORD_TEMPLATE_OFF"]]);

    // One a person went back from can be approved, and nothing but that id is.
    const approve = async (id: string) => (await run(user, "switch", { approved: [id] })).entries.map((entry) => [entry.outcome, ...entry.codes]);
    expect((await approve(madeOf(back.id)))[1]).toEqual(["SWITCHED", "WENT_BACK_TO_WORD"]);
    await switchTemplate(user.ctx, { templateId: back.id, stamp: (await planTemplateSwitch(user.ctx, back.id)).plan.stamp });

    const bytes = await W.file(W.text("ZZ new wording") + W.p(W.field("company.name")));
    const other = await wordTemplate(user, "ZZ other", bytes);
    await db.documentTemplate.update({ where: { id: changed.id }, data: { contentJson: other.contentJson! } });
    await db.documentTemplate.update({ where: { id: other.id }, data: { deletedAt: new Date() } });
    const again = await run(user, "apply");
    expect(again.entries.map((entry) => entry.outcome)).toEqual(["CONVERTED", "HELD", "HELD"]);
    expect(again.entries[0]!.madeTemplateId).not.toBe(madeOf(changed.id));
  });

  it("an automation that is on and does not fit holds the switch", async () => {
    const user = await person("script-automation");
    const word = await wordTemplate(user, "ZZ asks", await W.file(W.p(W.field("company.name") + W.field("custom.fees"))));
    await run(user, "apply");
    const row = await makeAutomation({ workspaceId: user.workspaceId, ownerId: user.userId, trigger: "COMPANY_CREATED", status: "ENABLED" });
    await db.automationStep.create({ data: { workspaceId: user.workspaceId, automationId: row.id, position: 0, actionType: "PREPARE_DOCUMENT", config: { templateIds: [word.id], values: {} } } });
    expect(await outcomes(user, "switch")).toEqual([["HELD", "AUTOMATION_DOES_NOT_FIT"]]);
    expect((await db.documentTemplate.findUniqueOrThrow({ where: { id: word.id } })).isActive).toBe(true);
  });

  it("refuses to remove a Word template while something needs it, and says what", async () => {
    const user = await person("script-needs");
    const { workspaceId, company, ctx } = user;
    const word = await wordTemplate(user);
    const start = async () => (await startGenerationBatch(ctx, { templateIds: [word.id], companyIds: [company.id], masterValues: {} })).items[0]!;
    const [unfinished, letter, enveloped] = [await start(), await start(), await start()];
    await run(user, "apply");
    await run(user, "switch");
    const kept = async () => {
      const [entry] = await outcomes(user, "remove");
      expect((await db.documentTemplate.findUniqueOrThrow({ where: { id: word.id } })).deletedAt).toBeNull();
      expect(entry![0]).toBe("REPLACED");
      return entry!.slice(1);
    };
    expect(await kept()).toEqual(["UNFINISHED_DOCUMENT"]);
    await db.documentGenerationBatchItem.updateMany({ where: { workspaceId }, data: { status: "GENERATED" } });
    await db.generatedDocument.update({ where: { id: unfinished.documentId! }, data: { deletedAt: new Date() } });

    const agreement = await db.serviceAgreement.create({ data: { workspaceId, generatedDocumentId: letter.documentId!, primaryCompanyId: company.id, authorizedRepresentativeSnapshots: [], signerContactIds: [], agreementDate: new Date("2026-11-25"), status: "DRAFT" } });
    expect(await kept()).toEqual(["OPEN_AGREEMENT"]);
    await db.serviceAgreement.update({ where: { id: agreement.id }, data: { status: "EFFECTIVE" } });

    const envelope = await db.esigningEnvelope.create({ data: { workspaceId, createdById: user.userId, title: "ZZ", certificateId: "zz-" + workspaceId, status: "DRAFT" } });
    await db.esigningEnvelopeDocument.create({ data: { workspaceId, envelopeId: envelope.id, sourceKind: "GENERATED", generatedDocumentId: enveloped.documentId!, fileName: "ZZ.pdf", originalHash: "0", pageCount: 1, sortOrder: 0, fileSize: 1 } });
    expect(await kept()).toEqual(["DRAFT_ENVELOPE"]);
    await db.esigningEnvelope.update({ where: { id: envelope.id }, data: { status: "VOIDED" } });

    const preset = await db.documentTemplatePreset.create({ data: { workspaceId, name: "ZZ straight", normalizedName: "zz straight", createdById: user.userId } });
    const item = await db.documentTemplatePresetItem.create({ data: { workspaceId, presetId: preset.id, templateId: word.id, displayOrder: 0 } });
    expect(await kept()).toEqual(["PRESET"]);
    await db.documentTemplatePresetItem.delete({ where: { id: item.id } });

    const row = await makeAutomation({ workspaceId, ownerId: user.userId, trigger: "COMPANY_CREATED", status: "PAUSED" });
    const step = await db.automationStep.create({ data: { workspaceId, automationId: row.id, position: 0, actionType: "PREPARE_DOCUMENT", config: { templateIds: [word.id], values: {} } } });
    expect(await kept()).toEqual(["AUTOMATION"]);
    await db.automationStep.delete({ where: { id: step.id } });

    const draft = await saveWizardDraft(ctx, { state: { step: 1, templateIds: [word.id], companyIds: [], category: "", query: "", masterValues: {} } });
    expect(await kept()).toEqual(["WIZARD_DRAFT"]);
    await db.generationWizardDraft.delete({ where: { id: draft.id } });
    expect(await outcomes(user, "remove")).toEqual([["REMOVED"]]);
  });

  it("one that fails in an unexpected way is reported, the rest go on, and the next run takes it up", async () => {
    const user = await person("script-halfway");
    for (let i = 0; i < 3; i++) await wordTemplate(user);
    Object.assign(mocks, { calls: 0, stopAt: 2 });
    const report = await run(user, "apply");
    mocks.stopAt = 0;
    expect(report.entries.map((entry) => [entry.outcome, ...entry.codes])).toEqual([["CONVERTED"], ["FAILED", "UNEXPECTED_ERROR", "Error"], ["CONVERTED"]]);
    expect(JSON.stringify(report)).not.toContain("power cut");
    expect((await outcomes(user, "apply")).map(([outcome]) => outcome)).toEqual(["TO_SWITCH", "CONVERTED", "TO_SWITCH"]);
    expect(await db.documentTemplate.count({ where: { workspaceId: user.workspaceId } })).toBe(6);
  });

  it("works only as an active member, with that person's own permissions", async () => {
    const reader = await person("script-reader", [["templates", "READ"], ["templates", "UPDATE"], ["automations", "READ"]]);
    const other = await person("script-stranger");
    await wordTemplate(reader);
    await expect(staffCtx(reader.workspaceId, other.userId)).rejects.toThrow("not an active member");
    expect(await outcomes(reader, "apply")).toEqual([["FAILED", "PERMISSION_DENIED"]]);
    const email = (await db.user.findUniqueOrThrow({ where: { id: reader.userId } })).email;
    expect((await staffCtx(reader.workspaceId, email.toUpperCase())).userId).toBe(reader.userId);
  });

  it("takes one step at a time and refuses what it does not know", () => {
    const who = ["--workspace", "w", "--user", "u"];
    const none = { workspaceId: "w", user: "u", step: "dry-run", out: null, approved: [], again: false, comparePrint: false, undo: null };
    expect(parseConvertArgs(who)).toEqual(none);
    expect(parseConvertArgs([...who, "--remove", "--out", "f"])).toEqual({ ...none, step: "remove", out: "f" });
    expect(parseConvertArgs([...who, "--switch", "--out", "f", "--approve", "a, b"])).toEqual({ ...none, step: "switch", out: "f", approved: ["a", "b"] });
    expect(parseConvertArgs([...who, "--apply", "--again"])).toEqual({ ...none, step: "apply", again: true });
    expect(parseConvertArgs([...who, "--undo", "f"])).toEqual({ ...none, step: "undo", undo: "f" });
    expect(parseConvertArgs([...who, "--compare-print"])).toEqual({ ...none, comparePrint: true });
    expect(parseConvertArgs([...who, "--apply", "--compare-print", "--again"])).toEqual({ ...none, step: "apply", again: true, comparePrint: true });
    const wrong = [
      [...who, "--compare-print", "--remove"], [...who, "--compare-print", "--undo", "f"], [...who, "--compare-print", "--switch", "--out", "f"], [], ["--workspace", "w"], [...who, "--apply", "--switch"], [...who, "--force"], [...who, "--out"], ["--workspace", "--user", "u"], [...who, "--user", "v"],
      [...who, "--switch"], [...who, "--approve", "a"], [...who, "--switch", "--out", "f", "--approve", "a,,b"], [...who, "--again"], [...who, "--undo"], [...who, "--undo", "f", "--remove"],
    ];
    for (const args of wrong) expect(() => parseConvertArgs(args), args.join(" ")).toThrow("Usage:");
  });
});
