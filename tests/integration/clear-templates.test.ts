import "./load-test-env";
import fc from "fast-check";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import { ConflictError, NotFoundError, PermissionError, ValidationError } from "@/lib/errors";
import { clearResult } from "@/lib/templates/clear/clear-result";
import { finaliseGeneratedDocument } from "@/server/generation/finalise-generated-document";
import { generateBatchItem } from "@/server/generation/generate-batch-item";
import { getGeneratedDocument } from "@/server/generation/get-generated-document";
import { readGeneratedDocx } from "@/server/generation/read-generated-docx";
import { readGeneratedPdf } from "@/server/generation/read-generated-pdf";
import { listBinGroups } from "@/server/recycle-bin/list-bin-groups";
import { listDeletedItems } from "@/server/recycle-bin/list-deleted-items";
import { purgeDeletedBefore } from "@/server/recycle-bin/purge-deleted-before";
import { restoreTemplate } from "@/server/recycle-bin/restore-template";
import { clearTemplates } from "@/server/templates/clear/clear-templates";
import { readClearFacts } from "@/server/templates/clear/read-clear-facts";
import { undoBinGroup } from "@/server/templates/clear/undo-bin-group";
import { archiveTemplate } from "@/server/templates/archive-template";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeAutomation } from "./helpers/make-automation";
import { makeClearFixture } from "./helpers/make-clear-fixture";
import { waitForLock } from "./helpers/wait-for-lock";

vi.mock("@/lib/pdf/html-to-signable-pdf", () => ({ htmlToSignablePdf: async ({ html }: { html: string }) => ({ bytes: Buffer.from("%PDF-1.4 ZZ UX TEST " + html), anchors: [] }) }));
vi.mock("@/lib/pdf/convert-docx-to-pdf", () => ({ convertDocxToPdf: async () => ({ kind: "unavailable" }) }));

type Fixture = Awaited<ReturnType<typeof makeClearFixture>>;
const made: string[] = [];
const fixture = async (label: string) => {
  const t = await makeClearFixture(label);
  made.push(t.ws.id);
  return t;
};
afterAll(async () => {
  for (const id of made) await deleteTestWorkspace(db, id);
});
const ids = (list: readonly { id: string }[]) => list.map((one) => one.id);
const word = (more: object = {}) => ({ oakDoc: { storageKey: "zz/none.docx", sha256: "b".repeat(64), fileName: "ZZ.docx", fileSize: 1, fieldTags: ["company.name"], schemaVersion: 1, ...more } }) as never;
const planned = async (t: Fixture, keep: { templateIds?: string[]; sectionIds?: string[] } = {}) => {
  const result = clearResult(await readClearFacts(t.owner), { templateIds: [], sectionIds: [], ...keep });
  return { result, go: { templateIds: ids(result.templates.go), sectionIds: ids(result.sections.go) } };
};
const clear = async (t: Fixture, keep = {}) => clearTemplates(t.owner, { go: (await planned(t, keep)).go, word: "REMOVE" });
const binned = async (t: Fixture) => {
  const { templates, sections } = await t.rows();
  return [...templates, ...sections].filter((one) => one.deletedAt !== null).map((one) => one.id).sort();
};

describe("removing all templates but some (integration)", () => {
  let t: Fixture;
  beforeAll(async () => {
    t = await fixture("clear");
  });

  it("locks the agreement's templates, their Word originals and every scope, and says why; a letter known only by name is ticked to begin with", async () => {
    const facts = await readClearFacts(t.owner);
    const why = (id: string) => [...facts.templates, ...facts.sections].find((one) => one.id === id)!.lock;
    expect([t.msa, t.msaWord, t.used, t.byName, t.plain].map((one) => why(one.id))).toEqual(["Holds a service agreement", "Word original of ZZ UX TEST Agreement", "Used by 1 service agreement", null, null]);
    expect([t.scope, t.oldScope, t.pastScope, t.foot].map((one) => why(one.id))).toEqual(["Scope of Annual compliance", "Scope of ZZ Old service, an archived service", "Scope in a service agreement", null]);
    expect(facts.templates.filter((one) => one.suggested !== null).map((one) => [one.id, one.suggested])).toEqual([[t.byName.id, "Named like an engagement letter"]]);
    expect(facts.templates.find((one) => one.id === t.presetTemplate.id)!.prints).toEqual([t.standard.id]);
    const { result } = await planned(t, { templateIds: [t.plain.id] });
    expect(result.because).toMatchObject({ [t.foot.id]: "Printed by ZZ UX TEST Plain letter", [t.inner.id]: "Printed by ZZ UX TEST Plain letter", [t.withinScope.id]: "Inside ZZ scope" });
    expect(ids(result.sections.go).sort()).toEqual([t.loose.id, t.standard.id].sort());
  });

  it("a Word template whose file cannot be read is ticked to begin with, and says why; one whose tags are known is not", async () => {
    const more = [await t.template("ZZ UX TEST Corporate services", word()), await t.template("ZZ UX TEST Notice", word({ sha256: "c".repeat(64), unsupportedTags: [] })), await t.template("ZZ UX TEST Services", word({ sha256: "d".repeat(64), unsupportedTags: ["agreement.feeTable"] }))];
    const facts = await readClearFacts(t.owner);
    const of = more.map(({ id }) => facts.templates.find((one) => one.id === id)!);
    expect(of.map(({ lock, suggested }) => [lock, suggested])).toEqual([[null, "Its Word file can't be read, so it may hold a service agreement"], [null, null], ["Holds a service agreement", null]]);
    await db.documentTemplate.deleteMany({ where: { id: { in: ids(more) } } });
  });

  it("clears and gives back the same rows, whatever is kept, and nothing locked ever goes", async () => {
    const facts = await readClearFacts(t.owner);
    const before = await t.rows();
    await fc.assert(
      fc.asyncProperty(fc.subarray(ids(facts.templates)), fc.subarray(ids(facts.sections)), async (templateIds, sectionIds) => {
        const { go } = await planned(t, { templateIds, sectionIds });
        if (go.templateIds.length + go.sectionIds.length === 0) return;
        const moved = await clearTemplates(t.owner, { go, word: "REMOVE" });
        const gone = await binned(t);
        expect(gone).toEqual([...go.templateIds, ...go.sectionIds].sort());
        expect(gone.filter((id) => [...t.locked.templateIds, ...t.locked.sectionIds, ...templateIds, ...sectionIds].includes(id))).toEqual([]);
        expect(moved).toMatchObject({ templates: go.templateIds.length, sections: go.sectionIds.length });
        expect(await undoBinGroup(t.owner, { groupId: moved.groupId })).toEqual({ templates: go.templateIds.length, sections: go.sectionIds.length, others: 0 });
        expect(await t.rows()).toEqual(before);
      }),
      { numRuns: 12 },
    );
  }, 120_000);

  it("refuses anything locked, a wrong word, somebody who is not an owner and an agent, and then nothing has moved", async () => {
    const { go } = await planned(t);
    const send = (more: Partial<typeof go>, word = "REMOVE", ctx = t.owner) => clearTemplates(ctx, { go: { ...go, ...more }, word });
    for (const id of t.locked.templateIds) await expect(send({ templateIds: [...go.templateIds, id] })).rejects.toBeInstanceOf(ConflictError);
    for (const id of t.locked.sectionIds) await expect(send({ sectionIds: [...go.sectionIds, id] })).rejects.toBeInstanceOf(ConflictError);
    // The letter stays, so the section it prints cannot go.
    await expect(send({ templateIds: go.templateIds.filter((id) => id !== t.plain.id) })).rejects.toThrow("changed while you were looking");
    await expect(send({}, "remove")).rejects.toBeInstanceOf(ValidationError);
    await expect(send({ templateIds: [], sectionIds: [] })).rejects.toBeInstanceOf(ValidationError);
    await expect(send({}, "REMOVE", t.maker)).rejects.toBeInstanceOf(PermissionError);
    await expect(send({}, "REMOVE", { ...t.owner, actor: "agent", channel: "mcp" })).rejects.toBeInstanceOf(PermissionError);
    await expect(readClearFacts(t.maker)).rejects.toBeInstanceOf(PermissionError);
    expect(await binned(t)).toEqual([]);
  });

  it("refuses, with its name, while an automation that is on makes one of the templates; a paused one is counted only", async () => {
    const row = await makeAutomation({ workspaceId: t.ws.id, ownerId: t.ownerId, trigger: "COMPANY_CREATED" });
    await db.automationStep.create({ data: { workspaceId: t.ws.id, automationId: row.id, position: 0, actionType: "PREPARE_DOCUMENT", config: { templateIds: [t.letter.id], values: {} } } });
    await expect(clear(t)).rejects.toThrow(row.name + " is on and uses ZZ UX TEST Cover letter.");
    expect(await binned(t)).toEqual([]);
    await db.automation.update({ where: { id: row.id }, data: { status: "PAUSED" } });
    const { result } = await planned(t);
    expect(result.automations.map((one) => [one.id, one.on])).toEqual([[row.id, false]]);
    const moved = await clear(t);
    await undoBinGroup(t.owner, { groupId: moved.groupId });
  });

  it("shows the clearing in the recycle bin as one group, with who did it, and brings back what is still there", async () => {
    const early = await archiveTemplate(t.owner, t.letter.id);
    const moved = await clear(t);
    const [group] = await listBinGroups(t.owner);
    expect(group).toMatchObject({ id: moved.groupId, cleared: true, templates: moved.templates, sections: moved.sections, deletedByName: "ZZ UX TEST Owner" });
    const list = await listDeletedItems(t.owner);
    expect(list.items.find((one) => one.id === t.plain.id)?.deletedByName).toBe("ZZ UX TEST Owner");
    // Moves by hand since, however many, do not push it out.
    await db.auditLog.createMany({ data: Array.from({ length: 201 }, (_, i) => ({ workspaceId: t.ws.id, action: "TEMPLATES_BINNED", resource: "bin", resourceId: "zz-" + i, actorType: "PERSON", channel: "PORTAL", actorName: "ZZ", summary: "ZZ", after: { templateIds: [t.used.id], sectionIds: [], deletedAt: new Date().toISOString() } })) as never });
    expect((await listBinGroups(t.owner)).map((one) => one.id)).toEqual([moved.groupId]);
    // One brought back by hand with the sections it prints, and one put there before, are not the group's.
    await restoreTemplate(t.owner, { id: t.plain.id });
    expect((await listBinGroups(t.owner))[0]).toMatchObject({ templates: moved.templates - 1, sections: moved.sections - 2 });
    expect(await undoBinGroup(t.owner, { groupId: moved.groupId })).toEqual({ templates: moved.templates - 1, sections: moved.sections - 2, others: 3 });
    expect(await binned(t)).toEqual([early.kind === "done" ? early.value.id : ""]);
    await expect(undoBinGroup(t.owner, { groupId: moved.groupId })).rejects.toBeInstanceOf(ConflictError);
    await expect(undoBinGroup(t.owner, { groupId: "zz" })).rejects.toBeInstanceOf(NotFoundError);
    await restoreTemplate(t.owner, { id: t.letter.id });
    const audit = await db.auditLog.findMany({ where: { workspaceId: t.ws.id, resource: "bin", resourceId: moved.groupId }, orderBy: { at: "asc" } });
    expect(audit.map((one) => one.action)).toEqual(["TEMPLATES_CLEARED", "BIN_GROUP_RESTORED"]);
  });

  it("of two clearings at the same moment one is done, and the other says that something changed", async () => {
    const before = await t.rows();
    const { go } = await planned(t);
    const both = await Promise.allSettled([clearTemplates(t.owner, { go, word: "REMOVE" }), clearTemplates(t.owner, { go, word: "REMOVE" })]);
    const done = both.flatMap((one) => (one.status === "fulfilled" ? [one.value] : []));
    const refused = both.flatMap((one) => (one.status === "rejected" ? [one.reason] : []));
    expect(done).toHaveLength(1);
    expect(refused[0]).toBeInstanceOf(ConflictError);
    expect(await db.auditLog.count({ where: { workspaceId: t.ws.id, resource: "bin", resourceId: done[0]!.groupId } })).toBe(1);
    await undoBinGroup(t.owner, { groupId: done[0]!.groupId });
    expect(await t.rows()).toEqual(before);
  });

  it("waits for a save that is under way, and then keeps the section the saved template now prints", async () => {
    const { go } = await planned(t, { templateIds: [t.used.id] });
    let clearing: Promise<unknown> = Promise.resolve();
    const text = t.doc("Dear {{company.name}},", "{{> loose}}") as object;
    await db.$transaction(async (tx) => {
      await tx.documentTemplate.update({ where: { id: t.used.id }, data: { contentJson: text } });
      clearing = clearTemplates(t.owner, { go, word: "REMOVE" }).catch((err: unknown) => err);
      await waitForLock(tx);
    });
    expect(await clearing).toBeInstanceOf(ConflictError);
    expect(await binned(t)).toEqual([]);
    await db.documentTemplate.update({ where: { id: t.used.id }, data: { contentJson: t.used.contentJson as object } });
  });
});

describe("documents and a clearing (integration)", () => {
  it("leaves made, signed and finalised documents byte for byte as they were: they open, print and download", async () => {
    const t = await fixture("clear-made");
    const [draft, signed, final] = [await t.make(t.plain.id), await t.make(t.letter.id), await t.make(t.plain.id)];
    expect([draft, signed, final].map((one) => one.status)).toEqual(["GENERATED", "GENERATED", "GENERATED"]);
    await db.generatedDocument.updateMany({ where: { id: final.documentId }, data: { metadata: {} } });
    await finaliseGeneratedDocument(t.owner, { documentId: final.documentId });
    await db.generatedDocument.update({ where: { id: signed.documentId }, data: { status: "FINALIZED", signedAt: new Date("2026-12-01T00:00:00Z") } });
    const look = async () => ({
      rows: await db.generatedDocument.findMany({ where: { workspaceId: t.ws.id }, orderBy: { id: "asc" } }),
      files: await Promise.all([draft, signed, final].map(async ({ documentId }) => ({
        opened: (await getGeneratedDocument(t.owner, { documentId })) as unknown,
        pdf: Buffer.from((await readGeneratedPdf(t.owner, { documentId })).bytes).toString("base64"),
        docx: Buffer.from((await readGeneratedDocx(t.owner, { documentId })).bytes).toString("base64"),
      }))),
    });
    await look();
    const before = await look();
    const moved = await clear(t);
    expect(await look()).toEqual(before);
    // A document points at these, so they are never removed for good; the rest goes with the nightly job.
    await db.documentTemplate.updateMany({ where: { workspaceId: t.ws.id, deletedAt: { not: null } }, data: { deletedAt: new Date("2026-11-01T00:00:00Z") } });
    await db.templatePartial.updateMany({ where: { workspaceId: t.ws.id, deletedAt: { not: null } }, data: { deletedAt: new Date("2026-11-01T00:00:00Z") } });
    await purgeDeletedBefore(t.owner, new Date("2026-11-20T00:00:00Z"));
    const left = await t.rows();
    expect(left.templates.filter((one) => one.deletedAt).map((one) => one.id).sort()).toEqual([t.plain.id, t.letter.id].sort());
    // What the letter in the bin prints stays with it, or it could not come back whole.
    expect(left.sections.filter((one) => one.deletedAt).map((one) => one.id).sort()).toEqual([t.foot.id, t.inner.id].sort());
    expect(await look()).toEqual(before);
    expect(moved.templates).toBeGreaterThan(2);
  });

  it("finishes a batch that was started before, with the words it was started with", async () => {
    const t = await fixture("clear-batch");
    const same = await t.make(t.plain.id);
    const batch = await t.start([t.plain.id, t.presetTemplate.id, t.word.id]);
    await clear(t);
    const results = [];
    for (const item of batch.items) results.push(await generateBatchItem(t.owner, { batchId: batch.batchId, itemId: item.itemId }));
    expect(results.map((one) => [one.status, one.message])).toEqual(batch.items.map(() => ["GENERATED", ""]));
    const html = async (id: string) => (await db.generatedDocument.findUniqueOrThrow({ where: { id } })).content;
    expect(await html(batch.items[0]!.documentId)).toBe(await html(same.documentId));
    expect(await html(batch.items[0]!.documentId)).toContain("ZZ inner words");
    // A new one cannot be started.
    await expect(t.start([t.plain.id])).rejects.toThrow("ZZ UX TEST Plain letter is in the recycle bin.");
  });

  it("a document being started at the same moment is either made whole or refused", async () => {
    const t = await fixture("clear-race");
    const { go } = await planned(t);
    const [cleared, ...starts] = await Promise.allSettled([clearTemplates(t.owner, { go, word: "REMOVE" }), t.start([t.plain.id]), t.start([t.letter.id]), t.start([t.plain.id])]);
    expect(cleared.status).toBe("fulfilled");
    for (const one of starts) {
      if (one.status === "rejected") {
        expect(one.reason).toBeInstanceOf(ValidationError);
        continue;
      }
      const item = one.value.items[0]!;
      expect((await generateBatchItem(t.owner, { batchId: one.value.batchId, itemId: item.itemId })).status).toBe("GENERATED");
      expect((await db.generatedDocument.findUniqueOrThrow({ where: { id: item.documentId } })).content).not.toMatch(/missing (section|partial)/);
    }
  });
});
