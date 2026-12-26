// @vitest-environment node
import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { leaveOutResolutions } from "@/app/(staff)/documents/generate/_lib/leave-out-resolutions";
import { db } from "@/lib/db/client";
import type { ResolutionList } from "@/lib/templates/resolutions/resolution-list-schema";
import { runPrepareDocumentStep } from "@/server/automations/actions/documents/run-prepare-document-step";
import { problemsForPrepareDocument } from "@/server/automations/problems-for-prepare-document";
import { generateBatchItem } from "@/server/generation/generate-batch-item";
import { openSetupDocuments } from "@/server/generation/setup/open-setup-documents";
import { startGenerationBatch } from "@/server/generation/start-generation-batch";
import { runMcpTool } from "@/server/mcp/run-mcp-tool";
import { generateDocumentTool } from "@/server/mcp/tools/generate-document";
import { createTemplate } from "@/server/templates/create-template";
import { templateAsSections } from "@/server/templates/template-as-sections";
import { updateTemplate } from "@/server/templates/update-template";
import { claimedRecordStep } from "./helpers/claimed-record-step";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeResolutionFixture } from "./helpers/make-resolution-fixture";

vi.mock("@/lib/pdf/html-to-pdf", () => ({ htmlToPdf: async () => new TextEncoder().encode("%PDF-1.4 ZZ UX TEST") }));

const workspaces: string[] = [];
beforeAll(() => {
  process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
});
afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

const TEXT = { "resolution.items": "## ZZ GIVEN\nRESOLVED to do what was given." };
const LIST: ResolutionList = { subject: "", items: [{ id: "x", kind: "CUSTOM", heading: "ZZ GIVEN", body: "RESOLVED to do what was given." }] };
const REFUSED = "ZZ UX TEST Resolutions has no place for the resolutions given";

// A template with standing resolutions, published from its page: they are sections of it now, and it has no place for others.
async function published(label: string) {
  const t = await makeResolutionFixture(label);
  workspaces.push(t.workspaceId);
  const row = await db.documentTemplate.findUniqueOrThrow({ where: { id: t.template.id } });
  const { doc } = await templateAsSections(t.ctx, row);
  await updateTemplate(t.ctx, row.id, { name: row.name, category: "RESOLUTION", pageSize: "A4", contentJson: doc }, row.version, { allSections: true });
  const input = { templateIds: [row.id], masterValues: { "resolution.date": "2026-12-25", "custom.bankName": "ZZ Bank", "custom.newOffice": "1 ZZ Road" } };
  const made = () => db.generatedDocument.count({ where: { workspaceId: t.workspaceId } });
  return { ...t, input, made };
}

describe("resolutions given for a template that has no place for them (integration)", () => {
  it("are refused by name for a batch, as a text or as a list of one document, and nothing is made; without any its own print", async () => {
    const t = await published("given-batch");
    const start = (more: object) => startGenerationBatch(t.ctx, { ...t.input, companyIds: [t.company.id], fillDefaults: true, ...more });
    const own = (answers: object) => ({ own: { [t.company.id]: { [t.template.id]: answers } } });
    await expect(start({ masterValues: { ...t.input.masterValues, ...TEXT } })).rejects.toThrow(REFUSED);
    await expect(start(own({ masterValues: TEXT }))).rejects.toThrow(REFUSED);
    await expect(start(own({ resolutions: LIST }))).rejects.toThrow(REFUSED);
    // All of them taken out in a draft: its own would print instead of none.
    await expect(start(own({ resolutions: { subject: "", items: [] } }))).rejects.toThrow(REFUSED);
    expect(await t.made()).toBe(0);
    const { batchId, items } = await start({ masterValues: { ...t.input.masterValues, "resolution.items": "  " } });
    expect((await generateBatchItem(t.ctx, { batchId, itemId: items[0]!.itemId })).status).toBe("GENERATED");
  });

  it("are told on the page and in an opened draft, as something that can be left out", async () => {
    const t = await published("given-page");
    const open = (more: object) => openSetupDocuments(t.ctx, { ...t.input, companyId: t.company.id, open: t.input.templateIds, ...more });
    for (const more of [{ masterValues: { ...t.input.masterValues, ...TEXT } }, { own: { [t.company.id]: { [t.template.id]: { resolutions: LIST } } } }]) {
      expect((await open(more)).problems).toEqual([{ templateId: t.template.id, message: expect.stringContaining(REFUSED), given: "resolutions" }]);
    }
    expect((await open({})).problems).toEqual([]);
    // Left out for this document, by hand.
    const own = leaveOutResolutions({ [t.company.id]: { [t.template.id]: { resolutions: LIST } } }, { companyId: t.company.id, templateId: t.template.id });
    expect((await open({ masterValues: { ...t.input.masterValues, ...TEXT }, own })).problems).toEqual([]);
  });

  it("go to the other template of the batch that takes them, and a letter beside it is made", async () => {
    const t = await makeResolutionFixture("given-beside");
    workspaces.push(t.workspaceId);
    const line = (text: string) => ({ type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text }] }] });
    const { value: letter } = await createTemplate(t.ctx, { name: "ZZ UX TEST Letter", category: "LETTER", pageSize: "A4", contentJson: line("Dear all") });
    const start = (templateIds: string[]) => startGenerationBatch(t.ctx, { templateIds, companyIds: [t.company.id], fillDefaults: true, masterValues: { "resolution.date": "2026-12-25", ...TEXT } });
    expect((await start([t.template.id, letter.id])).items).toHaveLength(2);
    // Nothing of the batch takes them.
    await expect(start([letter.id])).rejects.toThrow("ZZ UX TEST Letter has no place for the resolutions given");
    // Another one that prints resolutions of its own does not print those in silence.
    const { value: other } = await createTemplate(t.ctx, { name: "ZZ UX TEST Other", category: "RESOLUTION", pageSize: "A4", contentJson: line("RESOLVED otherwise") });
    await expect(start([t.template.id, other.id])).rejects.toThrow("ZZ UX TEST Other has no place for the resolutions given");
  });

  it("are refused by name for an agent", async () => {
    const t = await published("given-agent");
    const agent = { ...t.ctx, actor: "agent" as const, channel: "mcp" as const, actorName: "ZZ UX TEST helper" };
    await db.mcpToolSetting.create({ data: { workspaceId: t.workspaceId, toolName: "generate_document", enabled: true } });
    const answer = await runMcpTool({ ctx: agent, tool: generateDocumentTool, args: { templateId: t.template.id, companyId: t.company.id, answers: { ...t.input.masterValues, ...TEXT } }, scopes: ["generate_document"], tokenId: "zz-token-given" });
    expect(JSON.stringify(answer)).toContain(REFUSED);
    expect(await t.made()).toBe(0);
  });

  it("stop an automation by name, before it is turned on and when it runs", async () => {
    const t = await published("given-automation");
    const config = { templateIds: [t.template.id], values: { ...Object.fromEntries(Object.entries(t.input.masterValues).map(([key, value]) => [key, "const:" + value])), "resolution.items": "const:" + TEXT["resolution.items"] } };
    expect(await problemsForPrepareDocument(t.ctx, "COMPANY_CREATED", config)).toEqual([expect.stringContaining(REFUSED)]);
    const step = await claimedRecordStep({ workspaceId: t.workspaceId, ownerId: t.userId, trigger: "COMPANY_CREATED", subjectId: t.company.id, actionType: "PREPARE_DOCUMENT", config });
    await expect(runPrepareDocumentStep(step.adapterInput)).rejects.toThrow(REFUSED);
    expect(await t.made()).toBe(0);
    const { "resolution.items": _given, ...values } = config.values;
    void _given;
    expect(await problemsForPrepareDocument(t.ctx, "COMPANY_CREATED", { ...config, values })).toEqual([]);
  });
});
