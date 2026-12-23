// @vitest-environment node
import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { getWizardDraft } from "@/server/generation/drafts/get-wizard-draft";
import { saveWizardDraft } from "@/server/generation/drafts/save-wizard-draft";
import { generateBatchItem } from "@/server/generation/generate-batch-item";
import { listGenerationSources } from "@/server/generation/list-generation-sources";
import { loadConfigureDetails } from "@/server/generation/sources/load-configure-details";
import { startGenerationBatch } from "@/server/generation/start-generation-batch";
import { loadWizardRuleValues } from "@/server/generation/sections/load-wizard-rule-values";
import type { CompanyAnswers } from "@/lib/templates/company-answers/company-answer-types";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import { ruleValuesInput } from "@/app/(staff)/documents/generate/_lib/rule-values-input";
import { recordRows } from "@/app/(staff)/documents/generate/_lib/record-rows";
import { sectionPlan } from "@/app/(staff)/documents/generate/_lib/section-plan";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeRecordFixture } from "./helpers/make-record-fixture";
import { printedRecordValues } from "./helpers/printed-record-values";

// The PDF itself is not under test here; the document's text is.
vi.mock("@/lib/pdf/html-to-pdf", () => ({ htmlToPdf: async () => new TextEncoder().encode("%PDF-1.4 ZZ UX TEST") }));
vi.mock("@/lib/pdf/convert-docx-to-pdf", () => ({ convertDocxToPdf: async () => ({ kind: "unavailable" }) }));

const KEYS = ["company.name", "company.uen", "company.registeredAddress", "company.incorporationDate", "company.financialYearEnd", "company.auditorName", "company.paidUpCapital"];
const CHANGES = {
  "company.registeredAddress": { text: "2 ZZ Quay\nSingapore 018956" },
  "company.incorporationDate": { text: "2020-02-29" },
  "company.financialYearEnd": { text: "30 june" },
  "company.auditorName": { text: "ZZ Audit & Co" },
};
const PRINTED = { "company.registeredAddress": "2 ZZ Quay\nSingapore 018956", "company.incorporationDate": "29 Feb 2020", "company.financialYearEnd": "30 Jun", "company.auditorName": "ZZ Audit & Co" };

const workspaces: string[] = [];
const setup = async (label: string) => {
  const t = await makeRecordFixture(label);
  workspaces.push(t.ws.id);
  const make = async (template: { id: string }, companyIds: string[], companyAnswers: object) => {
    const started = await startGenerationBatch(t.full, { templateIds: [template.id], companyIds, masterValues: {}, companyAnswers });
    const run = async (index = 0) => {
      const made = await generateBatchItem(t.full, { batchId: started.batchId, itemId: started.items[index]!.itemId });
      expect(made.message).toBe("");
      return printedRecordValues(t.full, started.items[index]!.documentId, KEYS);
    };
    return { started, run };
  };
  const kopi = await t.company("ZZ UX TEST Kopi", { incorporationDate: new Date("2018-01-05T00:00:00Z"), financialYearEndDay: 31, financialYearEndMonth: 12 });
  await t.address(kopi.id);
  return { ...t, kopi, make };
};
beforeAll(() => {
  process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
});
afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

describe("a record value changed for these documents", () => {
  it.each(["oakportal", "word"] as const)("prints in a %s template for that company only, and the record is not written", async (kind) => {
    const t = await setup("change-" + kind);
    const orchid = await t.company("ZZ UX TEST Orchid");
    const template = await t[kind](KEYS);
    const record = () => Promise.all([db.company.findMany({ where: { workspaceId: t.ws.id }, orderBy: { id: "asc" } }), db.companyAddress.findMany({ where: { workspaceId: t.ws.id } }), db.companyAuditor.count({ where: { workspaceId: t.ws.id } })]);
    const before = await record();
    const { started, run } = await t.make(template, [t.kopi.id, orchid.id], { [t.kopi.id]: CHANGES });
    const own = started.items.findIndex(({ companyId }) => companyId === t.kopi.id);
    expect(await run(own)).toEqual({ "company.name": t.kopi.name, "company.uen": t.kopi.uen, "company.paidUpCapital": null, ...PRINTED });
    expect(await run(1 - own)).toMatchObject({ "company.name": orchid.name, "company.registeredAddress": null, "company.auditorName": null });
    expect(await record()).toEqual(before);
    if (kind === "word") return;
    const { liveState } = await db.generatedDocument.findUniqueOrThrow({ where: { id: started.items[own]!.documentId } });
    const { fields } = liveState as { fields: Record<string, { source: string }> };
    expect([fields["company.auditorName"]!.source, fields["company.name"]!.source]).toEqual(["batch", "company"]);
  });

  it("is there again when an older draft is made again after the record changed", async () => {
    const t = await setup("change-again");
    const template = await t.oakportal(KEYS);
    // Only stored HTML: such a draft can be made again.
    await db.documentTemplate.update({ where: { id: template.id }, data: { contentJson: Prisma.DbNull } });
    const { run } = await t.make(template, [t.kopi.id], { [t.kopi.id]: CHANGES });
    expect(await run()).toMatchObject(PRINTED);
    await db.companyAddress.updateMany({ where: { companyId: t.kopi.id }, data: { fullAddress: "3 ZZ Lane" } });
    expect(await run()).toMatchObject(PRINTED);
  });

  it("prints the record's value when it is left blank", async () => {
    const t = await setup("change-blank");
    const { run } = await t.make(await t.oakportal(KEYS), [t.kopi.id], { [t.kopi.id]: { "company.registeredAddress": { text: "  " } } });
    expect((await run())["company.registeredAddress"]).toBe("1 ZZ Road\nSingapore 048616");
  });

  it("is refused for anything the templates do not print, or that may not be changed, in both kinds", async () => {
    const [t, stranger] = [await setup("change-refuse"), await setup("change-refuse-other")];
    const keys = ["company.name", "company.uen", "company.paidUpCapital", "company.entityType", "company.incorporationDate"];
    for (const template of [await t.oakportal([...keys, "contact.name", "firm.name", "today", "directors.isPlural"]), await t.word(keys)]) {
      const start = (answers: object, companyId = t.kopi.id, ctx = t.full) => startGenerationBatch(ctx, { templateIds: [template.id], companyIds: [t.kopi.id], masterValues: {}, companyAnswers: { [companyId]: answers } });
      for (const key of ["company.uen", "company.paidUpCapital", "company.entityType", "company.registeredAddress", "company.id", "company.workspaceId", "contact.name", "firm.name", "today", "directors.isPlural", "officers", "constructor"]) {
        await expect(start({ [key]: { text: "ZZ" } }), key).rejects.toThrow();
      }
      await expect(start({ "company.name": { person: "officer:zz" } })).rejects.toThrow("can't be changed");
      await expect(start({ "company.name": { text: "ZZ", details: { "company.uen": "ZZ" } } })).rejects.toThrow("can't be changed");
      await expect(start({ "company.name": { text: "ZZ Tan S1234567D" } })).rejects.toThrow("ID number");
      await expect(start({ "company.incorporationDate": { text: "someday" } })).rejects.toThrow("Enter a date");
      await expect(start({ "company.name": { text: "ZZ" } }, stranger.kopi.id)).rejects.toThrow("not in this batch");
      await expect(start({ "company.name": { text: "ZZ" } }, t.kopi.id, stranger.full)).rejects.toThrow();
      await expect(start({ "company.name": { text: "ZZ Fine" } })).resolves.toBeTruthy();
    }
    expect(await db.documentGenerationBatch.count({ where: { workspaceId: t.ws.id } })).toBe(2);
  });

  it("decides a section's rule, on the page as when the documents are made", async () => {
    const t = await setup("change-rule");
    const line = (text: string) => ({ type: "paragraph", content: [{ type: "text", text }] });
    const section = (id: string, text: string, rule: SectionAttrs["rule"]) => ({ type: "oakSection", attrs: { ...newSectionAttrs(id, "ZZ " + id, "off"), rule }, content: [line(text)] });
    const rule = (value: string) => ({ field: "company.auditorName", op: "equals" as const, value });
    const contentJson = { type: "doc", content: [line("Company {{company.name}}."), section("audit", "Audited by {{company.auditorName}}.", rule("ZZ New")), section("other", "Old auditor.", rule("ZZ Old"))] };
    const template = await db.documentTemplate.update({ where: { id: (await t.oakportal(["company.name"])).id }, data: { contentJson } });
    await db.companyAuditor.create({ data: { workspaceId: t.ws.id, companyId: t.kopi.id, name: "ZZ Old" } });
    const wizard = (await listGenerationSources(t.full)).templates.filter(({ id }) => id === template.id);
    for (const [answers, on, says] of [[{}, "other", "Old auditor."], [{ "company.auditorName": { text: "ZZ New" } }, "audit", "Audited by ZZ New."], [{ "company.auditorName": { text: "ZZ Other" } }, null, "Company ZZ"]] as const) {
      const companyAnswers: CompanyAnswers = { [t.kopi.id]: { ...answers } };
      const input = ruleValuesInput({ templates: wizard, companyIds: [t.kopi.id], specs: [], questions: [], shared: {}, answers: companyAnswers });
      const plan = sectionPlan({ templates: wizard, companyIds: [t.kopi.id], ticks: { batch: {}, companies: {} }, shared: {}, loaded: (await loadWizardRuleValues(t.full, input!)).values });
      expect(plan[0]!.decisions.filter((one) => one.on).map(({ id }) => id)).toEqual(on === null ? [] : [on]);
      // The card has a row for the auditor for as long as it is changed. "ZZ Other" below prints it nowhere.
      const read = (await loadConfigureDetails(t.full, { templateIds: [template.id], companyIds: [t.kopi.id], documents: [{ companyId: t.kopi.id, templateId: template.id, keys: plan[0]!.printed }] }))[t.kopi.id]!;
      const row = recordRows(read.record, companyAnswers[t.kopi.id], { read: true, sent: companyAnswers[t.kopi.id] }).find(({ key }) => key === "company.auditorName");
      expect(row && [row.changed, row.unused]).toEqual("company.auditorName" in answers ? (on === null ? [null, "section"] : ["ZZ New", null]) : undefined);
      const { started, run } = await t.make(template, [t.kopi.id], companyAnswers);
      await run();
      const { content } = await db.generatedDocument.findUniqueOrThrow({ where: { id: started.items[0]!.documentId } });
      expect(content).toContain(says);
      if (on !== "audit") expect(content).not.toContain("Audited by");
      if (on !== "other") expect(content).not.toContain("Old auditor.");
    }
  });

  it("prints in the capitals and the date pattern of a Word field, exactly as the card says", async () => {
    const t = await setup("change-styles");
    const keys = ["company.name", "company.auditorName", "company.incorporationDate", "company.lastAgmDate", "company.registeredAddress"];
    const word = await t.word([{ tag: keys[0]!, title: "Name · UPPERCASE" }, { tag: keys[1]!, title: "Auditor · Title Case" }, { tag: keys[2]!, datePattern: "dd/MM/yyyy" }, { tag: keys[3]!, title: "AGM · do MMMM yyyy · UPPERCASE" }, { tag: keys[4]!, title: "Address · UPPERCASE" }]);
    const own = { "company.name": { text: "ZZ Orchid & Co" }, "company.auditorName": { text: "ZZ AUDIT LLP" }, "company.incorporationDate": { text: "2020-02-29" }, "company.lastAgmDate": { text: "2025-06-30" }, "company.registeredAddress": { text: "2 zz Quay\nSingapore 018956" } };
    const { record } = (await loadConfigureDetails(t.full, { templateIds: [word.id], companyIds: [t.kopi.id], documents: [{ companyId: t.kopi.id, templateId: word.id, keys: [] }] }))[t.kopi.id]!;
    const { started, run } = await t.make(word, [t.kopi.id], { [t.kopi.id]: own });
    await run();
    const printed = await printedRecordValues(t.full, started.items[0]!.documentId, keys);
    expect(printed).toEqual({ "company.name": "ZZ ORCHID & CO", "company.auditorName": "Zz Audit Llp", "company.incorporationDate": "29/02/2020", "company.lastAgmDate": "30TH JUNE 2025", "company.registeredAddress": "2 ZZ QUAY\nSINGAPORE 018956" });
    expect(Object.fromEntries(recordRows(record, own, { read: true, sent: own }).map(({ key, changed }) => [key, changed]))).toEqual(printed);
  });

  it("leaves a trace that names the company and the fields, never a value, and none when nothing was changed", async () => {
    const t = await setup("change-audit");
    const template = await t.oakportal(KEYS);
    const audits = () => db.auditLog.findMany({ where: { workspaceId: t.ws.id, action: "GENERATION_RECORD_CHANGED" } });
    await t.make(template, [t.kopi.id], {});
    expect(await audits()).toEqual([]);
    const { started } = await t.make(template, [t.kopi.id], { [t.kopi.id]: CHANGES });
    const found = await audits();
    expect(found.map(({ summary, resourceId }) => [summary, resourceId])).toEqual([["Changed Auditor, Financial year end, Incorporation date and Registered address of " + t.kopi.name + " for these documents only", started.batchId]]);
    expect(JSON.stringify(found, (_key, value: unknown) => (typeof value === "bigint" ? String(value) : value))).not.toMatch(/ZZ Quay|018956|2020-02-29|30 june|ZZ Audit/i);
  });

  it("of a field whose Word file no longer prints it stops neither the page nor its other changes, and starting still refuses it", async () => {
    const t = await setup("change-replaced");
    const word = await t.word(["company.name"]);
    const companyAnswers = { [t.kopi.id]: { "company.name": { text: "ZZ New" }, "company.auditorName": { text: "ZZ Gone" } } };
    await expect(loadWizardRuleValues(t.full, { templateIds: [word.id], companyIds: [t.kopi.id], masterValues: {}, companyAnswers })).resolves.toBeTruthy();
    await expect(t.make(word, [t.kopi.id], companyAnswers)).rejects.toThrow("can't be changed");
  });

  it("never takes a key that is no field name", async () => {
    const t = await setup("change-proto");
    const answers = JSON.parse('{"__proto__":{"text":"ZZ Forged"}}') as object;
    await t.make(await t.oakportal(KEYS), [t.kopi.id], { [t.kopi.id]: answers });
    expect(JSON.stringify(await db.documentGenerationBatchItem.findMany({ where: { workspaceId: t.ws.id } }))).not.toContain("ZZ Forged");
  });

  it("comes back as typed from a saved draft", async () => {
    const t = await setup("change-draft");
    const companyAnswers = { [t.kopi.id]: CHANGES };
    const saved = await saveWizardDraft(t.full, { state: { step: 3, templateIds: ["zz"], companyIds: [t.kopi.id], category: "All", query: "", masterValues: {}, companyAnswers } });
    expect((await getWizardDraft(t.full, saved.id)).state.companyAnswers).toEqual(companyAnswers);
  });

  it("is offered for the company fields a Word template names", async () => {
    const t = await setup("change-sources");
    const word = await t.word(["company.name", "custom.venue"]);
    const { templates } = await listGenerationSources(t.full);
    expect(templates.find(({ id }) => id === word.id)).toMatchObject({ recordKeys: ["company.name"] });
  });
});
