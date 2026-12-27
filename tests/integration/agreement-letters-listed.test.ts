// @vitest-environment node
import "./load-test-env";
import fc from "fast-check";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import { listAgreementDocuments } from "@/server/generation/agreement/list-agreement-documents";
import { countGeneratedDocuments } from "@/server/generation/count-generated-documents";
import { generateBatchItem } from "@/server/generation/generate-batch-item";
import { listGenerationWork } from "@/server/generation/list-generation-work";
import { startGenerationBatch } from "@/server/generation/start-generation-batch";
import { paletteGeneratedDocuments } from "@/server/shell/palette-generated-documents";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeGenerateFixture } from "./helpers/make-generate-fixture";
import { makeRole } from "./helpers/make-role";
import { personCtx } from "./helpers/person-ctx";

vi.mock("@/lib/pdf/html-to-pdf", () => ({ htmlToPdf: async () => new TextEncoder().encode("%PDF-1.4 ZZ UX TEST") }));

let t: Awaited<ReturnType<typeof makeGenerateFixture>>;
let run = 0;
beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
  t = await makeGenerateFixture("agreement-letters");
}, 60_000);
afterAll(async () => deleteTestWorkspace(db, t.ws.id));

type Letter = { written: boolean; final: boolean; status: "DRAFT" | "EFFECTIVE" | "CANCELLED"; started: boolean };
// An agreement as Money makes it, with its own letter; none: a document without one.
async function letter(one: Letter | null): Promise<{ id: string; agreementId: string | null }> {
  const companyId = t.companies[0]!.id;
  const { id } = await db.generatedDocument.create({ data: { workspaceId: t.ws.id, companyId, title: "ZZ UX TEST Letter " + ++run, content: one && !one.written ? "" : "<p>ZZ</p>", placeholderData: {}, createdById: t.full.userId!, status: one?.final ? "FINALIZED" : "DRAFT" } });
  if (!one) return { id, agreementId: null };
  const agreement = await db.serviceAgreement.create({ data: { workspaceId: t.ws.id, generatedDocumentId: id, primaryCompanyId: companyId, authorizedRepresentativeSnapshots: [], signerContactIds: [], agreementDate: new Date("2026-11-25"), status: one.status, activatedAt: one.started ? new Date() : null } });
  return { id, agreementId: agreement.id };
}
const ids = async (more: object = {}) => (await listGenerationWork(t.full, { status: "all", q: "", page: 1, limit: 200, ...more })).rows.map(({ id }) => id);

describe("the letters of agreements in the list of documents (integration)", () => {
  // Regression: a letter nobody had made stood in the list as a draft to go on with, and one of a cancelled draft stayed there for good; then what somebody wrote in one of a cancelled draft could not be found at all.
  it("one that was never made is in no list, count or search; one that was, of a cancelled draft, is under Archived and says so; any other is in all of them", async () => {
    const kinds = fc.record({ written: fc.boolean(), final: fc.boolean(), status: fc.constantFrom("DRAFT" as const, "EFFECTIVE" as const, "CANCELLED" as const), started: fc.boolean() }).filter((one) => (one.written || !one.final) && one.started === (one.status === "EFFECTIVE" || (one.status === "CANCELLED" && one.started)));
    const never: Letter = { written: false, final: false, status: "DRAFT", started: false };
    await fc.assert(
      fc.asyncProperty(fc.option(kinds, { freq: 6 }), async (one) => {
        await db.serviceAgreement.deleteMany({ where: { workspaceId: t.ws.id } });
        await db.generatedDocument.deleteMany({ where: { workspaceId: t.ws.id } });
        const { id } = await letter(one);
        const isCancelled = one !== null && one.written && one.status === "CANCELLED" && !one.started;
        const isListed = !one || (one.written && !isCancelled);
        const want = isListed ? [id] : [];
        const status = one?.final ? "FINALIZED" : "DRAFT";
        expect(await ids()).toEqual(want);
        expect(await ids({ q: "letter " + run })).toEqual(want);
        expect(await ids({ status })).toEqual(want);
        expect(await ids({ companyId: t.companies[0]!.id, sort: { key: "title", dir: "asc" } })).toEqual(want);
        expect((await paletteGeneratedDocuments(t.full, "letter " + run, 5)).map((row) => row.id)).toEqual(want);
        const { total, counts } = await listGenerationWork(t.full, { status: "all", q: "", page: 1, limit: 200 });
        expect([total, counts.all, counts[status]]).toEqual([want.length, want.length, want.length]);
        expect((await countGeneratedDocuments(t.full, undefined, t.companies[0]!.id)).all).toBe(want.length);
        for (const q of ["", "letter " + run]) {
          const archived = await listGenerationWork(t.full, { status: "ARCHIVED", q, page: 1, limit: 200 });
          expect([archived.rows.map((row) => [row.id, (row as { isCancelledLetter?: boolean }).isCancelledLetter]), archived.total, archived.counts.ARCHIVED]).toEqual(isCancelled ? [[[id, true]], 1, 1] : [[], 0, 0]);
        }
      }),
      { numRuns: 25, seed: 20261228, examples: [[never], [{ ...never, written: true }], [{ ...never, written: true, status: "CANCELLED" }], [{ ...never, written: true, final: true, status: "CANCELLED", started: true }], [null]] },
    );
  }, 60_000);

  it("the agreement names the documents made for it in Generate documents, and nobody else's", async () => {
    const [mine, other] = [await letter({ written: false, final: false, status: "DRAFT", started: false }), await letter({ written: false, final: false, status: "DRAFT", started: false })];
    const { batchId, items } = await startGenerationBatch(t.full, { templateIds: [t.resolution.id, t.consent.id], companyIds: [t.companies[0]!.id], masterValues: {}, fillDefaults: true });
    for (const { itemId } of items) await generateBatchItem(t.full, { batchId, itemId });
    const item = await db.documentGenerationBatchItem.findUniqueOrThrow({ where: { id: items[0]!.itemId } });
    await db.documentGenerationBatchItem.update({ where: { id: item.id }, data: { configuration: { ...(item.configuration as object), agreementId: mine.agreementId } } });
    const made = await db.generatedDocument.findUniqueOrThrow({ where: { id: items[0]!.documentId } });
    expect(await listAgreementDocuments(t.full, mine.agreementId!)).toEqual([{ id: made.id, title: made.title, status: "DRAFT", madeAt: made.createdAt.toISOString(), isLetter: false, signed: null, envelope: null }]);
    expect(await listAgreementDocuments(t.full, other.agreementId!)).toEqual([]);
    const role = await makeRole(t.ws.id, [["billing", "READ"]]);
    expect(await listAgreementDocuments(personCtx(t.full.userId!, t.ws.id, role.id), mine.agreementId!)).toEqual([]);
    await db.generatedDocument.update({ where: { id: made.id }, data: { deletedAt: new Date() } });
    expect(await listAgreementDocuments(t.full, mine.agreementId!)).toEqual([]);
  }, 60_000);
});
