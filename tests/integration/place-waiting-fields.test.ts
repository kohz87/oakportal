import "./load-test-env";
import { existsSync } from "node:fs";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { loadPlaceNotes } from "@/app/(staff)/documents/esigning/new/_data/load-place-notes";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { PermissionError } from "@/lib/errors";
import { chromePath } from "@/lib/pdf/chrome-path";
import { autoPlaceSignatureFields } from "@/server/esigning/auto-place-signature-fields";
import { placeWaitingFields } from "@/server/esigning/place-waiting-fields";
import { setEnvelopeRecipients } from "@/server/esigning/set-envelope-recipients";
import { makeBatchEnvelope } from "@/server/generation/signing/make-batch-envelope";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeSigningBatchFixture } from "./helpers/make-signing-batch-fixture";
import { signingBatchDriver } from "./helpers/signing-batch-driver";


// A letter without a place to sign names nobody, so its envelope has neither signers nor boxes. Once a person adds the signers, the boxes are placed by itself, once.
describe.skipIf(!existsSync(chromePath()))("the boxes of an envelope that waits for its signers", () => {
  let t: Awaited<ReturnType<typeof makeSigningBatchFixture>>;
  let ctx: Ctx;
  let run = 0;
  const workspaces: string[] = [];
  const key = () => "zz-waiting-key-" + ++run;
  const { make, input, envelopes } = signingBatchDriver(() => ctx, () => t.ws.id);

  beforeAll(() => {
    process.env.MAIL_MODE = "outbox";
    process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
  });
  beforeEach(async () => {
    t = await makeSigningBatchFixture("place-waiting-fields");
    workspaces.push(t.ws.id);
    ctx = t.sender;
  }, 60_000);
  afterAll(async () => {
    for (const id of workspaces) await deleteTestWorkspace(db, id);
  });

  const letterAlone = async () => {
    const made = await make([t.letter], [t.companies[0]!], key());
    const { envelopeId } = await makeBatchEnvelope(ctx, input(made, 0, t.companies));
    return envelopeId;
  };
  const sign = (envelopeId: string, ...names: string[]) =>
    setEnvelopeRecipients(ctx, { envelopeId, signingOrder: "PARALLEL", recipients: names.map((name) => ({ name, email: name.toLowerCase().replace(/ /g, ".") + "@example.com", role: "Signer", address: null, contactId: null, officerId: null, type: "SIGNER", group: null, order: null, requiresAccessCode: false, documentIds: [] })) });
  const boxes = (envelopeId: string) => db.esigningDocumentFieldDefinition.findMany({ where: { envelopeId, type: "SIGNATURE" }, orderBy: { id: "asc" } });
  const notes = async (id: string) => loadPlaceNotes(ctx, id);

  it("are placed for each signer once somebody signs, and never a second time", async () => {
    const envelopeId = await letterAlone();
    const [envelope] = await envelopes();
    expect([envelope!.recipients, envelope!.fieldDefinitions, await notes(envelopeId)]).toEqual([[], [], { placesWaiting: true, placesSuggested: false }]);
    // Nobody signs yet: it goes on waiting.
    expect(await placeWaitingFields(ctx, { envelopeId })).toBeNull();
    expect((await notes(envelopeId)).placesWaiting).toBe(true);

    const { recipients } = await sign(envelopeId, "ZZ Ana", "ZZ Ben");
    // Two tabs leave the step at the same moment.
    const both = await Promise.all([placeWaitingFields(ctx, { envelopeId }), placeWaitingFields(ctx, { envelopeId })]);
    expect(both.filter((one) => one !== null)).toHaveLength(1);
    expect(both.find((one) => one !== null)!.notice).toMatch(/check them before sending/);
    expect((await boxes(envelopeId)).map(({ recipientId }) => recipientId).sort()).toEqual(recipients.map(({ id }) => id).sort());
    expect(await notes(envelopeId)).toEqual({ placesWaiting: false, placesSuggested: true });

    // Somebody took them all out: that is their choice.
    await db.esigningDocumentFieldDefinition.deleteMany({ where: { envelopeId } });
    expect(await placeWaitingFields(ctx, { envelopeId })).toBeNull();
    expect(await boxes(envelopeId)).toEqual([]);
  }, 120_000);

  it("are placed once as well in a draft from before the batch noted that it waits, and in none that was left half made or has boxes", async () => {
    const envelopeId = await letterAlone();
    const { metadata } = await db.esigningEnvelope.findUniqueOrThrow({ where: { id: envelopeId } });
    const { leftByBatch } = metadata as { leftByBatch: string };
    const put = (note: Record<string, string | boolean>) => db.esigningEnvelope.update({ where: { id: envelopeId }, data: { metadata: note } });
    await put({ leftByBatch, madeByBatch: false });
    expect((await notes(envelopeId)).placesWaiting).toBe(false);
    await put({ leftByBatch });
    expect(await notes(envelopeId)).toEqual({ placesWaiting: true, placesSuggested: false });
    await sign(envelopeId, "ZZ Ana");
    const both = await Promise.all([placeWaitingFields(ctx, { envelopeId }), placeWaitingFields(ctx, { envelopeId })]);
    expect(both.filter((one) => one !== null)).toHaveLength(1);
    expect((await boxes(envelopeId)).length).toBe(1);
    expect((await notes(envelopeId)).placesWaiting).toBe(false);
    await put({ leftByBatch });
    expect([(await notes(envelopeId)).placesWaiting, await placeWaitingFields(ctx, { envelopeId })]).toEqual([false, null]);
  }, 120_000);

  it("are left to the person who has placed one", async () => {
    const envelopeId = await letterAlone();
    await sign(envelopeId, "ZZ Ana", "ZZ Ben");
    await autoPlaceSignatureFields(ctx, { envelopeId });
    const [own] = await boxes(envelopeId);
    await db.esigningDocumentFieldDefinition.deleteMany({ where: { envelopeId, id: { not: own!.id } } });
    expect(await placeWaitingFields(ctx, { envelopeId })).toBeNull();
    expect(await db.esigningDocumentFieldDefinition.findMany({ where: { envelopeId } })).toEqual([own]);
  }, 120_000);

  it("are placed only by a person who may change envelopes, and only in a draft", async () => {
    const envelopeId = await letterAlone();
    await sign(envelopeId, "ZZ Ana");
    await expect(placeWaitingFields(t.full, { envelopeId })).rejects.toThrow(PermissionError);
    await expect(placeWaitingFields({ ...ctx, actor: "agent" }, { envelopeId })).rejects.toThrow(/Agents cannot/);
    await db.esigningEnvelope.update({ where: { id: envelopeId }, data: { status: "SENT" } });
    await expect(placeWaitingFields(ctx, { envelopeId })).rejects.toThrow(/draft/i);
    expect([await boxes(envelopeId), (await notes(envelopeId)).placesWaiting]).toEqual([[], true]);
  }, 120_000);

  it("wait in no other envelope: one with blocks has its boxes, and is not said to be guessed", async () => {
    const made = await make([t.papers], [t.companies[0]!], key());
    const { envelopeId } = await makeBatchEnvelope(ctx, input(made, 0, t.companies));
    const before = await boxes(envelopeId);
    expect([before.length, await notes(envelopeId), await placeWaitingFields(ctx, { envelopeId })]).toEqual([3, { placesWaiting: false, placesSuggested: false }, null]);
    expect(await boxes(envelopeId)).toEqual(before);
  }, 120_000);
});
