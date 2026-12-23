// @vitest-environment node
import "./load-test-env";
import fc from "fast-check";
import { afterAll, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { renderLiveHtml } from "@/lib/live-doc/render-live-html";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { generateBatchItem } from "@/server/generation/generate-batch-item";
import { openSetupDocuments } from "@/server/generation/setup/open-setup-documents";
import { startGenerationBatch } from "@/server/generation/start-generation-batch";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeGenerateFixture } from "./helpers/make-generate-fixture";

vi.mock("@/lib/pdf/html-to-pdf", () => ({ htmlToPdf: async () => new TextEncoder().encode("%PDF-1.4 ZZ UX TEST") }));

const workspaces: string[] = [];
afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

const word = fc.constantFrom("", "ZZ <Lane> & Co", "ZZ {{bank.name}}", "ZZ 咖啡", "ZZ plain");
const day = fc.constantFrom("", "2027-01-15", "2026-12-31");
const values = fc.record({ "meeting.date": day, "effective.date": day, "return.date": day, "bank.name": fc.constantFrom("", "ZZ Bank", "ZZ Savings") }, { requiredKeys: [] });
const batch = fc.record({
  values,
  // Who is picked by place among the directors, a typed name, or nobody on purpose.
  director: fc.oneof(fc.nat(2), word, fc.constant(null)),
  signers: fc.option(fc.uniqueArray(fc.nat(2), { minLength: 1, maxLength: 3 }), { nil: null }),
  ticks: fc.record({ bank: fc.boolean(), appoint: fc.boolean() }, { requiredKeys: [] }),
  // For the second document alone.
  own: fc.option(values, { nil: null }),
  renamed: fc.option(fc.constant("ZZ Renamed Pte. Ltd."), { nil: null }),
  // Words somebody wrote in each document, or null where nobody opened it.
  wrote: fc.tuple(...[0, 1, 2].map(() => fc.option(word, { nil: null }))),
});
const line = (text: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text }] });
const say = (live: LiveDocument, text: string): LiveDocument =>
  text === "" ? live : { ...live, doc: { ...live.doc, content: live.doc.content!.map((node, i) => (i === 0 ? { ...node, content: [...node.content!, line(text)] } : node)) } };

it("whatever is answered, ticked, picked or written, and whether it was opened or not, each draft is what its page showed", async () => {
  process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
  const t = await makeGenerateFixture("setup-property");
  workspaces.push(t.ws.id);
  const company = t.companies[0]!;
  const templates = [t.resolution, t.consent, t.letter];
  const officers = (await db.companyOfficer.findMany({ where: { companyId: company.id }, orderBy: { name: "asc" } })).map(({ id }) => "officer:" + id);
  const base = { templateIds: templates.map(({ id }) => id), templateVersions: Object.fromEntries(templates.map(({ id, version }) => [id, version])) };
  await fc.assert(
    fc.asyncProperty(batch, async ({ values: masterValues, director, signers, ticks, own, renamed, wrote }) => {
      const answers = {
        ...base,
        masterValues,
        companyAnswers: {
          [company.id]: {
            ...(typeof director === "number" ? { "new.name": { person: officers[director]!, origin: "listed" as const } } : director ? { "new.name": { text: director } } : {}),
            ...(renamed ? { "company.name": { text: renamed } } : {}),
          },
        },
        sections: { batch: { [t.resolution.id]: ticks }, companies: {} },
        ...(signers ? { people: { [company.id]: { "repeat.directors": signers.map((i) => officers[i]!) } } } : {}),
        own: own ? { [company.id]: { [t.consent.id]: { masterValues: own } } } : {},
      };
      const opened = await openSetupDocuments(t.full, { ...answers, companyId: company.id, open: base.templateIds });
      const pages = opened.documents.map(({ live }, i) => (wrote[i] === null ? live : say(live, wrote[i]!)));
      const started = await startGenerationBatch(t.full, { ...answers, companyIds: [company.id], fillDefaults: true });
      for (const [i, { id }] of templates.entries()) {
        const item = started.items.find((one) => one.templateId === id)!;
        const result = await generateBatchItem(t.full, { batchId: started.batchId, itemId: item.itemId, ...(wrote[i] === null ? {} : { shown: JSON.stringify(pages[i]) }) });
        expect(result).toMatchObject({ status: "GENERATED" });
        const made = await db.generatedDocument.findUniqueOrThrow({ where: { id: item.documentId } });
        expect(renderLiveHtml({ doc: made.contentJson, state: made.liveState } as unknown as LiveDocument)).toBe(renderLiveHtml(pages[i]!));
      }
    }),
    { numRuns: 25 },
  );
}, 120_000);
