import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import { addEnvelopeDocument } from "@/server/esigning/add-envelope-document";
import { EnvelopeStop } from "@/server/generation/signing/envelope-stop";
import { envelopeFailure } from "@/server/generation/signing/envelope-failure";
import { makeBatchEnvelope } from "@/server/generation/signing/make-batch-envelope";
import { loadDraftWorkflow } from "@/server/generation/workflow/load-draft-workflow";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeSigningBatchFixture } from "./helpers/make-signing-batch-fixture";
import { signingBatchDriver } from "./helpers/signing-batch-driver";

vi.mock("@/lib/pdf/html-to-pdf", () => ({ htmlToPdf: async () => (await import("./helpers/make-pdf-bytes")).makePdfBytes(["ZZ UX TEST"]) }));

vi.mock("@/server/esigning/add-envelope-document", async (original) => {
  const real = (await original()) as { addEnvelopeDocument: typeof addEnvelopeDocument };
  return { ...real, addEnvelopeDocument: vi.fn(real.addEnvelopeDocument) };
});

let t: Awaited<ReturnType<typeof makeSigningBatchFixture>>;
let run = 0;
beforeAll(async () => {
  process.env.MAIL_MODE = "outbox";
  process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
  t = await makeSigningBatchFixture("batch-envelope-ticked");
}, 60_000);
afterAll(async () => deleteTestWorkspace(db, t.ws.id));

const driver = signingBatchDriver(() => t.sender, () => t.ws.id);
const setup = async () => {
  const made = await driver.make([t.papers, t.minutes, t.letter], [t.companies[0]!], "zz-ticked-key-" + ++run);
  const args = driver.input(made, 0, t.companies);
  const ids = args.documentIds;
  // Only those at these places are ticked; the others are said to be left out, unless told is false.
  const press = async (at: number[], told = true) => {
    const ticked = ids.filter((_, index) => at.includes(index));
    const input = { ...args, documentIds: ticked, leftOut: told ? ids.filter((id) => !ticked.includes(id)) : [], seal: { signers: null, documents: args.seal.documents } };
    return { input, result: await makeBatchEnvelope(t.sender, input).catch((err: unknown) => err) };
  };
  const status = async () => (await db.generatedDocument.findMany({ where: { id: { in: ids } }, select: { id: true, status: true } })).sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id)).map((one) => one.status);
  const inside = async (envelopeId: string) => (await db.esigningEnvelopeDocument.findMany({ where: { envelopeId } })).map(({ generatedDocumentId }) => ids.indexOf(generatedDocumentId!)).sort();
  const count = () => db.esigningEnvelopeDocument.groupBy({ by: ["envelopeId"], where: { generatedDocumentId: { in: ids } } }).then((all) => all.length);
  return { ids, press, status, inside, count };
};

describe("the envelope of the ticked documents (integration)", () => {
  // Regression: pressed on one document, it finalised every document of the company without a word.
  it("finalises and takes the ticked ones alone, and the others can have an envelope of their own", async () => {
    const { ids, press, status, inside, count } = await setup();
    const first = (await press([0, 2])).result as { envelopeId: string; status: string };
    expect([first.status, await status(), await inside(first.envelopeId)]).toEqual(["ready", ["FINALIZED", "DRAFT", "FINALIZED"], [0, 2]]);
    // Pressed twice, it is the same one.
    expect((await press([0, 2])).result).toMatchObject({ status: "ready", envelopeId: first.envelopeId });
    const flow = await loadDraftWorkflow(t.sender, ids[1]!);
    expect(flow.batchId).not.toBeNull();
    expect(flow.documents.map(({ envelopeId }) => envelopeId)).toEqual([first.envelopeId, null, first.envelopeId]);

    const second = (await press([1])).result as { envelopeId: string; status: string };
    expect([second.status, await status(), await inside(second.envelopeId), await count()]).toEqual(["ready", ["FINALIZED", "FINALIZED", "FINALIZED"], [1], 2]);
    expect(second.envelopeId).not.toBe(first.envelopeId);
  }, 60_000);

  it("refuses a document it wasn't told of, and finalises nothing", async () => {
    const { ids, press, status, count } = await setup();
    const { result } = await press([0, 2], false);
    expect(result).toBeInstanceOf(EnvelopeStop);
    expect(result).toMatchObject({ stop: { reason: "unfinished", documentIds: [ids[1]] }, message: expect.stringContaining("Not every document of this company was listed") });
    expect([await status(), await count()]).toEqual([["DRAFT", "DRAFT", "DRAFT"], 0]);
    await expect(makeBatchEnvelope(t.sender, { ...(await press([0], false)).input, documentIds: ids, leftOut: [ids[0]] })).rejects.toThrow("both taken and left out");
    expect(await status()).toEqual(["DRAFT", "DRAFT", "DRAFT"]);
  }, 60_000);

  it("never puts a document in two envelopes: it names the one it is in", async () => {
    const { ids, press, status, count } = await setup();
    const { envelopeId } = (await press([0])).result as { envelopeId: string };
    const { input, result } = await press([0, 1, 2]);
    expect(result).toMatchObject({ stop: { reason: "taken", documentIds: [ids[0]] } });
    expect((await envelopeFailure(t.sender, input, result)).envelopeId).toBe(envelopeId);
    expect([await status(), await count()]).toEqual([["FINALIZED", "DRAFT", "DRAFT"], 1]);
    // A voided one leaves its documents free.
    await db.esigningEnvelope.update({ where: { id: envelopeId }, data: { status: "VOIDED" } });
    expect((await loadDraftWorkflow(t.sender, ids[1]!)).documents.map((one) => one.envelopeId)).toEqual([null, null, null]);
    expect((await press([0, 1, 2])).result).toMatchObject({ status: "ready" });
  }, 60_000);

  it("a document that was left out does not hold the others up when it is gone", async () => {
    const { ids, press, status } = await setup();
    await db.generatedDocument.update({ where: { id: ids[1]! }, data: { deletedAt: new Date() } });
    expect((await press([0, 2])).result).toMatchObject({ status: "ready" });
    expect(await status()).toEqual(["FINALIZED", "DRAFT", "FINALIZED"]);
  }, 60_000);

  // Counterexample found (review): the server failed halfway, the dialog showed its documents as free, and any other ticks were refused without saying which to leave out.
  it("one that stopped halfway marks every document it is for; the others can go, the same ones finish it, and a refusal names what to leave out", async () => {
    const { ids, press, inside, count } = await setup();
    const real = vi.mocked(addEnvelopeDocument).getMockImplementation()!;
    let calls = 0;
    vi.mocked(addEnvelopeDocument).mockImplementation(async (...args) => {
      calls += 1;
      if (calls === 2) throw new Error("ZZ the server failed");
      return real(...args);
    });
    expect((await press([0, 1])).result).toMatchObject({ message: "ZZ the server failed" });
    vi.mocked(addEnvelopeDocument).mockImplementation(real);
    const flow = async () => (await loadDraftWorkflow(t.sender, ids[2]!)).documents;
    const [one, two, free] = await flow();
    expect([one!.isHalf, two!.isHalf, free!.isHalf]).toEqual([true, true, false]);
    expect([two!.envelopeId, free!.envelopeId]).toEqual([one!.envelopeId, null]);
    const all = (await press([0, 1, 2])).result as Error;
    expect(all).toMatchObject({ stop: { reason: "taken", documentIds: [ids[0], ids[1]] }, envelopeId: one!.envelopeId });
    expect(all.message).toBe(one!.title + " and " + two!.title + " are in an envelope that isn’t finished, so no envelope was made. Leave them out, or open that envelope and discard it first.");
    const other = (await press([2])).result as { envelopeId: string; status: string };
    expect([other.status, await inside(other.envelopeId)]).toEqual(["ready", [2]]);
    expect((await press([0, 1])).result).toMatchObject({ status: "ready", envelopeId: one!.envelopeId });
    expect([await inside(one!.envelopeId!), (await flow()).map(({ isHalf }) => isHalf), await count()]).toEqual([[0, 1], [false, false, false], 2]);
  }, 60_000);

  it("a half-made one that is discarded leaves its documents free, for any ticks", async () => {
    const { ids, press, inside } = await setup();
    const real = vi.mocked(addEnvelopeDocument).getMockImplementation()!;
    vi.mocked(addEnvelopeDocument).mockImplementationOnce(real).mockRejectedValueOnce(new Error("ZZ the server failed"));
    await press([0, 1, 2]);
    const { envelopeId } = (await loadDraftWorkflow(t.sender, ids[2]!)).documents[2]!;
    expect(envelopeId).not.toBeNull();
    await db.esigningEnvelope.update({ where: { id: envelopeId! }, data: { deletedAt: new Date() } });
    const made = (await press([0, 2])).result as { envelopeId: string };
    expect(await inside(made.envelopeId)).toEqual([0, 2]);
  }, 60_000);

  // Counterexample found (review): the same ticks opened the voided envelope, or said that it was discarded, for good.
  it("after its envelope is closed in any way the same ticks make a new one, once however often and from however many windows it is pressed", async () => {
    const { ids, press, inside } = await setup();
    const seen = new Set<string>();
    const open = () => db.esigningEnvelope.count({ where: { documents: { some: { generatedDocumentId: ids[0]! } }, status: "DRAFT", deletedAt: null } });
    const CLOSE = [{ status: "VOIDED" }, { deletedAt: new Date() }, { status: "DECLINED" }, { status: "EXPIRED" }, { status: "SENT", expiresAt: new Date(Date.now() - 1000) }] as const;
    for (const [at, how] of [...CLOSE.entries(), [CLOSE.length, null] as const]) {
      const both = await Promise.all([press(at % 2 ? [0, 2] : [0, 1, 2]), press(at % 2 ? [0, 2] : [0, 1, 2])]);
      const ready = both.flatMap(({ result }) => (result instanceof Error ? [] : [(result as { envelopeId: string }).envelopeId]));
      expect(ready.length).toBeGreaterThan(0);
      const [envelopeId] = ready;
      expect((await press(at % 2 ? [0, 2] : [0, 1, 2])).result).toMatchObject({ status: "ready", notice: "", envelopeId });
      expect([seen.has(envelopeId!), await open(), await inside(envelopeId!)]).toEqual([false, 1, at % 2 ? [0, 2] : [0, 1, 2]]);
      seen.add(envelopeId!);
      if (how) await db.esigningEnvelope.update({ where: { id: envelopeId! }, data: how });
      // The same ticks twice in a row, too.
      if (how) {
        const again = (await press(at % 2 ? [0, 2] : [0, 1, 2])).result as { envelopeId: string };
        expect(seen.has(again.envelopeId)).toBe(false);
        seen.add(again.envelopeId);
        await db.esigningEnvelope.update({ where: { id: again.envelopeId }, data: how });
      }
    }
  }, 120_000);
});
