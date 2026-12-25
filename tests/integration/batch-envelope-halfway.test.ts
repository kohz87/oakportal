import "./load-test-env";
import { existsSync } from "node:fs";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { chromePath } from "@/lib/pdf/chrome-path";
import { addEnvelopeDocument } from "@/server/esigning/add-envelope-document";
import { finaliseGeneratedDocument } from "@/server/generation/finalise-generated-document";
import { saveLiveDocument } from "@/server/generation/live/save-live-document";
import { EnvelopeStop } from "@/server/generation/signing/envelope-stop";
import { makeBatchEnvelope } from "@/server/generation/signing/make-batch-envelope";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeSigningBatchFixture } from "./helpers/make-signing-batch-fixture";
import { signingBatchDriver } from "./helpers/signing-batch-driver";

vi.mock("@/server/esigning/add-envelope-document", async (original) => {
  const real = await original<typeof import("@/server/esigning/add-envelope-document")>();
  return { addEnvelopeDocument: vi.fn(real.addEnvelopeDocument) };
});
vi.mock("@/server/generation/finalise-generated-document", async (original) => {
  const real = await original<typeof import("@/server/generation/finalise-generated-document")>();
  return { finaliseGeneratedDocument: vi.fn(real.finaliseGeneratedDocument) };
});


// What is said, and what pressing again does, when the making of an envelope stops on the way. The real Chrome, because where people sign is read from the printed page.
describe.skipIf(!existsSync(chromePath()))("the envelope of a batch that stopped half way", () => {
  let t: Awaited<ReturnType<typeof makeSigningBatchFixture>>;
  let ctx: Ctx;
  let run = 0;
  const workspaces: string[] = [];
  const key = () => "zz-halfway-key-" + ++run;
  const { make, input, envelopes } = signingBatchDriver(() => ctx, () => t.ws.id);

  beforeAll(() => {
    process.env.MAIL_MODE = "outbox";
    process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
  });
  beforeEach(async () => {
    t = await makeSigningBatchFixture("batch-envelope-halfway");
    workspaces.push(t.ws.id);
    ctx = t.sender;
  }, 60_000);
  afterAll(async () => {
    for (const id of workspaces) await deleteTestWorkspace(db, id);
  });

  it("somebody saves the second document while they are finalised: the first is named, with what to do next, and pressing again goes on", async () => {
    const made = await make([t.papers, t.minutes], [t.companies[0]!], key());
    const [first, second] = made.drafts;
    const real = vi.mocked(finaliseGeneratedDocument).getMockImplementation()!;
    vi.mocked(finaliseGeneratedDocument).mockImplementationOnce(async (...args) => {
      const done = await real(...args);
      const doc = await db.generatedDocument.findUniqueOrThrow({ where: { id: second!.id } });
      await saveLiveDocument(t.full, { documentId: doc.id, revision: doc.revision, contentJson: JSON.parse(JSON.stringify(doc.contentJson).replace("were read", "were not read")) as unknown, liveState: doc.liveState });
      return done;
    });
    const stopped = await makeBatchEnvelope(ctx, input(made, 0, t.companies)).then(() => null, (err: unknown) => err as EnvelopeStop);
    expect(stopped).toBeInstanceOf(EnvelopeStop);
    expect(stopped!.stop).toEqual({ reason: "unfinished", documentIds: [second!.id] });
    expect(stopped!.message).toContain("Already finalised: " + first!.title + ". There is no envelope yet. Check " + second!.title + ", then try again.");
    // What it says is so, and nothing is unlocked.
    const status = async () => (await db.generatedDocument.findMany({ where: { id: { in: [first!.id, second!.id] } }, orderBy: { createdAt: "asc" } })).map((one) => one.status);
    expect([await status(), await envelopes()]).toEqual([["FINALIZED", "DRAFT"], []]);

    const again = await makeBatchEnvelope(ctx, input(made, 0, t.companies));
    expect(again).toMatchObject({ status: "changed", changed: [{ id: second!.id }] });
    expect((await makeBatchEnvelope(ctx, input(made, 0, t.companies, { seal: again.seal }))).status).toBe("ready");
    expect([await status(), (await envelopes()).map(({ documents }) => documents.length)]).toEqual([["FINALIZED", "FINALIZED"], [2]]);
  }, 120_000);

  it("the server is stopped between two documents: pressing again completes the envelope, and nobody is said to have changed it", async () => {
    const made = await make([t.papers, t.letter, t.minutes], [t.companies[0]!], key());
    const press = () => makeBatchEnvelope(ctx, input(made, 0, t.companies));
    const real = vi.mocked(addEnvelopeDocument).getMockImplementation()!;
    let calls = 0;
    let left: unknown = null;
    vi.mocked(addEnvelopeDocument).mockImplementation(async (...args) => {
      calls += 1;
      if (calls === 3) {
        left = (await envelopes())[0]!.metadata;
        throw new Error("ZZ the server stopped");
      }
      return real(...args);
    });
    await expect(press()).rejects.toThrow("ZZ the server stopped");
    vi.mocked(addEnvelopeDocument).mockImplementation(real);
    // A server that is stopped does nothing after that moment, so the note is the one of that moment.
    const [half] = await envelopes();
    expect(half!.documents).toHaveLength(2);
    await db.esigningEnvelope.update({ where: { id: half!.id }, data: { metadata: left as object } });

    expect(await press()).toMatchObject({ status: "ready", notice: "", envelopeId: half!.id });
    const [whole, ...none] = await envelopes();
    expect([none, whole!.documents.map(({ generatedDocumentId }) => generatedDocumentId), whole!.recipients.length]).toEqual([[], made.items.map(({ documentId }) => documentId), 3]);
  }, 120_000);
});
