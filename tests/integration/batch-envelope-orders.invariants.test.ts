import "./load-test-env";
import { existsSync } from "node:fs";
import fc from "fast-check";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { renderLiveHtml } from "@/lib/live-doc/render-live-html";
import { personRecordKey } from "@/lib/live-doc/people/person-record-key";
import { linkSignMarks } from "@/lib/pdf/link-sign-marks";
import { chromePath } from "@/lib/pdf/chrome-path";
import type { CompanySeal } from "@/lib/seal/document-seal";
import { saveLiveDocument } from "@/server/generation/live/save-live-document";
import { makeDraftOnce } from "@/server/generation/make-draft-once";
import { renameGeneratedDocument } from "@/server/generation/rename-generated-document";
import { openSetupDocuments } from "@/server/generation/setup/open-setup-documents";
import { EnvelopeStop } from "@/server/generation/signing/envelope-stop";
import { makeBatchEnvelope } from "@/server/generation/signing/make-batch-envelope";
import { readSetupSeal } from "@/server/generation/signing/read-setup-seal";
import { remakeBatchDraft } from "@/server/generation/signing/remake-batch-draft";
import { startSigningBatch } from "@/server/generation/signing/start-signing-batch";
import { createPartial } from "@/server/templates/create-partial";
import { createTemplate } from "@/server/templates/create-template";
import { updatePartial } from "@/server/templates/update-partial";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeSigningBatchFixture } from "./helpers/make-signing-batch-fixture";
import { makeUser } from "./helpers/make-user";
import { personCtx } from "./helpers/person-ctx";

const BY_OTHERS = ["address", "company", "clause", "template", "draft", "title", "email", "signer", "bin"] as const;
type Change = (typeof BY_OTHERS)[number];
type Step = { do: "show"; tab: 0 | 1 } | { do: "change"; what: Change } | { do: "send"; tab: 0 | 1; lost: boolean; during: Change | null } | { do: "both" };
// What stands on a page: each document by its template as a reader sees it, and the names of who signs.
type Drawn = { documents: Record<string, string>; signers: string[] };
// sendKey: a page that starts again has a new one. again: its document was read again after a draft failed.
type Tab = { sendKey: string; again: boolean; drawn: Drawn; seal: CompanySeal; shown: Record<string, string>; versions: Record<string, number>; batch: { batchId: string; items: { itemId: string; documentId: string; templateId: string }[] } | null };

const tab = fc.constantFrom<(0 | 1)[]>(0, 1);
const step: fc.Arbitrary<Step> = fc.oneof(
  { weight: 1, arbitrary: fc.record({ do: fc.constant("show" as const), tab }) },
  { weight: 4, arbitrary: fc.record({ do: fc.constant("change" as const), what: fc.constantFrom(...BY_OTHERS) }) },
  { weight: 4, arbitrary: fc.record({ do: fc.constant("send" as const), tab, lost: fc.boolean(), during: fc.option(fc.constantFrom(...BY_OTHERS), { nil: null }) }) },
  { weight: 1, arbitrary: fc.record({ do: fc.constant("both" as const) }) },
);

// The words themselves are compared here, and not seals: this test must not trust what it tests.
const reads = (title: string, live: LiveDocument) => title + "\n" + renderLiveHtml(live).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();

describe.skipIf(!existsSync(chromePath()))("whatever happens in whatever order, what an envelope holds is what the page that made it showed last", () => {
  const workspaces: string[] = [];
  beforeAll(() => {
    process.env.MAIL_MODE = "outbox";
    process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
  });
  afterAll(async () => {
    for (const id of workspaces) await deleteTestWorkspace(db, id);
  });

  const world = async () => {
    const t = await makeSigningBatchFixture("send-orders");
    workspaces.push(t.ws.id);
    const ctx: Ctx = t.sender;
    const line = (text: string) => ({ type: "paragraph", content: [{ type: "text", text }] });
    const role = await makeRole(t.ws.id, [["partials", "CREATE"], ["partials", "READ"], ["partials", "UPDATE"], ["templates", "READ"]]);
    const user = await makeUser({ name: "ZZ UX TEST Clause maker" });
    await makeMembership(user.id, t.ws.id, role.id);
    const maker = personCtx(user.id, t.ws.id, role.id);
    const clause = (n: number) => ({ name: "zz-clause", displayName: "ZZ clause", category: "AGREEMENT", contentJson: { type: "doc", content: [line("The fee is " + n + " dollars.")] } });
    const partial = (await createPartial(maker, clause(100))).value;
    const papers = t.papers.contentJson as { content: object[] };
    const agreement = (await createTemplate(t.maker, { name: "ZZ UX TEST Agreement", category: "RESOLUTION", pageSize: "A4", contentJson: { type: "doc", content: [...papers.content.slice(0, -1), line("{{> zz-clause}}"), papers.content.at(-1)!] } })).value;
    const templateIds = [agreement.id, t.minutes.id];
    const company = t.companies[0]!;
    const firstKey = "zz-orders-" + t.ws.id;
    let count = 0;

    const stored = () => db.generatedDocument.findMany({ where: { workspaceId: t.ws.id, deletedAt: null, contentJson: { not: { equals: null } as never } }, orderBy: { createdAt: "asc" } }).then((rows) => rows.filter((row) => row.liveState !== null));
    const liveOf = (row: { contentJson: unknown; liveState: unknown }) => ({ doc: row.contentJson, state: row.liveState }) as LiveDocument;
    // By others, with the functions their pages use. One that comes too late is refused, as it is for them.
    const change = async (what: Change): Promise<unknown> => {
      const n = ++count;
      const draft = (await stored())[n % 2];
      if (what === "address") return db.companyAddress.updateMany({ where: { companyId: company.id }, data: { fullAddress: n + " ZZ New Road" } });
      if (what === "company") return db.company.update({ where: { id: company.id }, data: { name: "ZZ UX TEST Renamed " + n + " Pte. Ltd." } });
      if (what === "clause") return updatePartial(maker, partial.id, clause(1000 + n));
      if (what === "template") return db.documentTemplate.update({ where: { id: t.minutes.id }, data: { contentJson: JSON.parse(JSON.stringify(t.minutes.contentJson).replace("read and agreed", "read and changed " + n)) as object, version: { increment: 1 } } });
      const director = await db.companyOfficer.findFirstOrThrow({ where: { companyId: company.id }, orderBy: { createdAt: "asc" } });
      if (what === "signer") return db.companyOfficer.update({ where: { id: director.id }, data: { name: "ZZ Director " + n } });
      if (what === "email") return db.contactDetail.updateMany({ where: { contactId: director.contactId!, detailType: "EMAIL" }, data: { value: "zz.other" + n + "@example.com" } });
      if (!draft) return null;
      if (what === "bin") return db.generatedDocument.updateMany({ where: { id: draft.id, status: "DRAFT" }, data: { deletedAt: new Date() } });
      if (what === "title") return renameGeneratedDocument(t.full, { documentId: draft.id, title: "ZZ Sale of the whole company " + n }).catch(() => null);
      const doc = JSON.parse(JSON.stringify(draft.contentJson).replace(/The (directors have resolved|minutes were read)/, "ZZ" + n + " The $1")) as object;
      return saveLiveDocument(t.full, { documentId: draft.id, revision: draft.revision, contentJson: doc, liveState: draft.liveState }).catch(() => null);
    };

    // Who signs, by name, as the signature blocks of the pages print them.
    const signersOf = (all: readonly LiveDocument[]) => [...new Map(all.flatMap((live) => linkSignMarks(renderLiveHtml(live)).marks.flatMap(({ mark }) => (mark.person && mark.field === "signature" ? [[personRecordKey(mark.person.key), mark.person.name] as const] : [])))).values()];
    const show = async (before: Tab | null): Promise<Tab> => {
      const { documents, versions } = await openSetupDocuments(ctx, { templateIds, templateVersions: {}, companyId: company.id, open: templateIds, sections: { batch: {}, companies: {} }, masterValues: {} });
      const shown = Object.fromEntries(documents.map((one) => [one.templateId, JSON.stringify(one.live)]));
      const seal = await readSetupSeal(ctx, { companyId: company.id, documents: documents.map((one) => ({ id: one.templateId, title: one.title, version: one.version, shown: shown[one.templateId], word: null, ids: one.ids })) });
      return { sendKey: before?.sendKey ?? firstKey, again: false, shown, versions, seal, batch: before?.batch ?? null, drawn: { documents: Object.fromEntries(documents.map((one) => [one.templateId, reads(one.title, one.live)])), signers: signersOf(documents.map(({ live }) => live)) } };
    };
    const known = new Set<string>();
    // Generate and then Create envelope, as the page does it: the drafts first, those that are gone anew, then the company. Gives the page after it, and the envelope that is there, with whether it was this press that made it.
    const send = async (from: Tab, lost: boolean): Promise<{ tab: Tab; envelopeId: string | null; first?: boolean }> => {
      let now = from;
      if (!now.batch) {
        const started = await startSigningBatch(ctx, { templateIds, companyIds: [company.id], masterValues: {}, templateVersions: now.versions, fillDefaults: true }, now.sendKey).catch(() => null);
        if (!started) return { tab: await show(now), envelopeId: null };
        now = { ...now, batch: started };
      }
      const batch = now.batch!;
      for (const { itemId, templateId } of batch.items) {
        const made = await makeDraftOnce(ctx, { batchId: batch.batchId, itemId, shown: now.shown[templateId] }).catch(() => null);
        // Try again reads the document again first; when that did not help either, the person makes the documents again.
        if (made?.status !== "GENERATED") return { tab: { ...(await show(now)), ...(now.again ? { sendKey: firstKey + "-" + ++count, batch: null } : { again: true }) }, envelopeId: null };
      }
      const byTemplate = <T,>(of: (templateId: string) => T) => Object.fromEntries(batch.items.map(({ documentId, templateId }) => [documentId, of(templateId)]));
      const result = await makeBatchEnvelope(ctx, { batchId: batch.batchId, companyId: company.id, documentIds: batch.items.map(({ documentId }) => documentId), seal: { signers: now.seal.signers, documents: byTemplate((id) => now.seal.documents[id]!) } }).catch((err: unknown) => err as Error);
      const ready = !(result instanceof Error) && result.status === "ready" ? result.envelopeId : null;
      const first = ready !== null && !known.has(ready);
      if (ready) known.add(ready);
      if (lost) return { tab: now, envelopeId: ready, first };
      if (result instanceof EnvelopeStop && (result.stop.reason === "gone" || result.stop.reason === "purged")) {
        const items = [];
        for (const item of batch.items) {
          const next = result.stop.documentIds.includes(item.documentId) ? await remakeBatchDraft(ctx, { batchId: batch.batchId, documentId: item.documentId }).catch(() => null) : null;
          items.push({ ...item, documentId: next?.documentId ?? item.documentId });
        }
        // Another tab was first with that: this one starts from the batch as it is.
        return { tab: { ...now, batch: items.some(({ documentId }, at) => documentId !== batch.items[at]!.documentId) ? { ...batch, items } : null }, envelopeId: null };
      }
      if (result instanceof Error) return { tab: now, envelopeId: null };
      if (result.status === "ready") return { tab: now, envelopeId: ready, first };
      // The person opens each draft that is different, and takes it so.
      const drawn: Drawn = { documents: { ...now.drawn.documents }, signers: now.drawn.signers };
      const templateOf = (id: string) => batch.items.find(({ documentId }) => documentId === id)!.templateId;
      for (const { id } of result.changed) {
        const row = await db.generatedDocument.findUniqueOrThrow({ where: { id } });
        drawn.documents[templateOf(id)] = reads(row.title, liveOf(row));
      }
      const all = await Promise.all(batch.items.map(({ documentId }) => db.generatedDocument.findUniqueOrThrow({ where: { id: documentId } })));
      drawn.signers = signersOf(all.map(liveOf));
      const seal = { signers: result.seal!.signers, documents: Object.fromEntries(Object.entries(result.seal!.documents).map(([id, one]) => [templateOf(id), one])) };
      return { tab: { ...now, drawn, seal }, envelopeId: null };
    };
    const out = () => db.esigningEnvelope.findMany({ where: { workspaceId: t.ws.id, deletedAt: null }, include: { recipients: true, documents: true } });
    // What is really in it, read from the envelope and its files.
    const went = async (envelopeId: string): Promise<Drawn> => {
      const envelopes = (await out()).filter(({ id }) => id === envelopeId);
      expect(envelopes).toHaveLength(1);
      const documents: Drawn["documents"] = {};
      for (const one of envelopes[0]!.documents) {
        const row = await db.generatedDocument.findUniqueOrThrow({ where: { id: one.generatedDocumentId! } });
        expect((await db.storedFile.findUniqueOrThrow({ where: { id: row.pdfFileId! } })).sha256).toBe(one.originalHash);
        documents[row.templateId!] = reads(one.fileName.replace(/\.pdf$/, ""), liveOf(row));
      }
      return { documents, signers: envelopes[0]!.recipients.map(({ name }) => name) };
    };
    return { change, show, send, out, went };
  };

  it("two tabs, changes by others at any moment, also while it is made, and lost answers", async () => {
    const seen = { made: 0, refused: 0 };
    await fc.assert(
      fc.asyncProperty(fc.array(step, { minLength: 2, maxLength: 9 }), async (steps) => {
        const w = await world();
        const tabs = [await w.show(null), await w.show(null)];
        // The envelope of each start of the page: never a second one.
        const done = new Map<string, string>();
        const press = async (at: number, lost: boolean) => {
          const before = tabs[at]!;
          const { tab: next, envelopeId, first } = await w.send(before, lost);
          tabs[at] = next;
          if (!envelopeId) return void (seen.refused += 1);
          expect(done.get(before.sendKey) ?? envelopeId).toBe(envelopeId);
          done.set(before.sendKey, envelopeId);
          // The other tab, or an earlier press, made it: it holds what was shown there.
          if (!first) return;
          seen.made += 1;
          const went = await w.went(envelopeId);
          expect(went.documents).toEqual(before.drawn.documents);
          expect([...went.signers].sort()).toEqual([...before.drawn.signers].sort());
        };
        for (const one of steps) {
          if (one.do === "show") tabs[one.tab] = await w.show(tabs[one.tab]!);
          else if (one.do === "change") await w.change(one.what);
          else if (one.do === "both") await Promise.all([press(0, false), press(1, false)]);
          else await Promise.all([press(one.tab, one.lost), one.during ? w.change(one.during) : null]);
        }
        // Left in peace, the person gets it out: each stop leads on. A tab whose answers are not those the drafts were started with is refused, so it is the other one that does.
        for (let turn = 0; turn < 12 && done.size === 0; turn += 1) await press(turn % 2, false);
        expect(done.size).toBeGreaterThan(0);
        expect(await w.out()).toHaveLength(done.size);
      }),
      { numRuns: Number(process.env.ZZ_RUNS ?? 12), endOnFailure: true, ...(process.env.ZZ_SEED ? { seed: Number(process.env.ZZ_SEED) } : {}) },
    );
    expect(seen.made).toBeGreaterThan(0);
    expect(seen.refused).toBeGreaterThan(0);
  }, 900_000);
});
