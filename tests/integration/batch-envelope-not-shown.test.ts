import "./load-test-env";
import { existsSync } from "node:fs";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { chromePath } from "@/lib/pdf/chrome-path";
import { saveLiveDocument } from "@/server/generation/live/save-live-document";
import { renameGeneratedDocument } from "@/server/generation/rename-generated-document";
import { makeBatchEnvelope } from "@/server/generation/signing/make-batch-envelope";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeSigningBatchFixture } from "./helpers/make-signing-batch-fixture";
import { signingBatchDriver } from "./helpers/signing-batch-driver";


// A document the page had not shown (nobody opened it, or it had a blank) has no seal. What somebody else changed in it since it was made is said all the same.
describe.skipIf(!existsSync(chromePath()))("the envelope of a batch with a document nobody had on the screen", () => {
  let t: Awaited<ReturnType<typeof makeSigningBatchFixture>>;
  let ctx: Ctx;
  let run = 0;
  const workspaces: string[] = [];
  const key = () => "zz-notshown-key-" + ++run;
  const { make, input, envelopes } = signingBatchDriver(() => ctx, () => t.ws.id);

  beforeAll(() => {
    process.env.MAIL_MODE = "outbox";
    process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
  });
  beforeEach(async () => {
    t = await makeSigningBatchFixture("batch-envelope-not-shown");
    workspaces.push(t.ws.id);
    ctx = t.sender;
  }, 60_000);
  afterAll(async () => {
    for (const id of workspaces) await deleteTestWorkspace(db, id);
  });

  const writes = async (who: Ctx, id: string) => {
    const doc = await db.generatedDocument.findUniqueOrThrow({ where: { id } });
    await saveLiveDocument(who, { documentId: id, revision: doc.revision, contentJson: JSON.parse(JSON.stringify(doc.contentJson).replace("Please read and sign", "Please do not sign")) as unknown, liveState: doc.liveState });
  };
  // The page has the resolution's seal and not the letter's.
  const pressed = async () => {
    const made = await make([t.papers, t.letter], [t.companies[0]!], key());
    const args = input(made, 0, t.companies);
    const [paper, letter] = made.drafts;
    return { letter: letter!, args: { ...args, seal: { signers: null, documents: { [paper!.id]: args.seal.documents[paper!.id]! } } } };
  };

  it("goes in when nobody touched it, and when only this person did", async () => {
    const first = await pressed();
    expect((await makeBatchEnvelope(ctx, first.args)).status).toBe("ready");
    const second = await pressed();
    await writes(ctx, second.letter.id);
    expect((await makeBatchEnvelope(ctx, second.args)).status).toBe("ready");
  }, 120_000);

  it("is said to be changed when somebody else wrote in it or renamed it; taken as it is now, it goes in", async () => {
    const { args, letter } = await pressed();
    await writes(t.full, letter.id);
    await renameGeneratedDocument(t.full, { documentId: letter.id, title: "ZZ Renamed letter" });
    const stopped = await makeBatchEnvelope(ctx, args);
    expect(stopped).toMatchObject({ status: "changed", changed: [{ id: letter.id, title: "ZZ Renamed letter", what: ["the text", "its name"], unseen: true }] });
    expect(await envelopes()).toEqual([]);
    expect(await db.generatedDocument.count({ where: { workspaceId: t.ws.id, status: "FINALIZED" } })).toBe(0);
    expect((await makeBatchEnvelope(ctx, { ...args, seal: stopped.seal! })).status).toBe("ready");
    expect((await envelopes())[0]!.documents.map(({ fileName }) => fileName)).toContain("ZZ Renamed letter.pdf");
  }, 120_000);
});
