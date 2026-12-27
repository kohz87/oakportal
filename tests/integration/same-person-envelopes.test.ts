// @vitest-environment node
import "./load-test-env";
import { existsSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { chromePath } from "@/lib/pdf/chrome-path";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { loadSignatureBlocks } from "@/app/(staff)/documents/esigning/new/_data/load-signature-blocks";
import { joinSamePerson } from "@/server/companies/same-person/join-same-person";
import { undoSamePerson } from "@/server/companies/same-person/undo-same-person";
import { sendEnvelope } from "@/server/esigning/send-envelope";
import { setEnvelopeFields } from "@/server/esigning/set-envelope-fields";
import { validateEnvelopeForSend } from "@/server/esigning/validate-envelope-for-send";
import { makeBatchEnvelope } from "@/server/generation/signing/make-batch-envelope";
import { createTemplate } from "@/server/templates/create-template";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeSigningBatchFixture } from "./helpers/make-signing-batch-fixture";
import { makeUser } from "./helpers/make-user";
import { personCtx } from "./helpers/person-ctx";
import { signingBatchDriver } from "./helpers/signing-batch-driver";

// Counterexample found (review, S11): a draft made while two entries were one kept one signer for both blocks after Undo, and was sent without a word.
describe.skipIf(!existsSync(chromePath()))("draft envelopes made while two entries were one person", () => {
  let t: Awaited<ReturnType<typeof makeSigningBatchFixture>>;
  let ctx: Ctx;
  let companyId = "";
  let keys: [string, string];
  let paper = { id: "" };
  const driver = signingBatchDriver(() => ctx, () => t.ws.id);

  beforeAll(async () => {
    process.env.MAIL_MODE = "outbox";
    process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
    t = await makeSigningBatchFixture("same-person-envelopes");
    ctx = { ...t.sender, actorName: "ZZ UX TEST Sender" };
    await db.rolePermission.createMany({ data: [{ roleId: ctx.roleId!, resource: "companies", action: "UPDATE" }] as never });
    companyId = t.companies[1]!.id;
    const post = await db.companyOfficer.findFirstOrThrow({ where: { companyId } });
    const holding = await db.companyShareholder.create({ data: { workspaceId: t.ws.id, companyId, name: post.name.toUpperCase(), shareholderType: "INDIVIDUAL", numberOfShares: 100 } });
    keys = ["officer:" + post.id, "shareholder:" + holding.id];
    const sign = (id: string, repeat: "directors" | "shareholders", role: string): TiptapNode => ({ type: "oakSection", attrs: { ...newSectionAttrs(id, role, "on"), repeat }, content: [{ type: "oakSignature", attrs: { role, fields: ["signature", "name", "date"] } }] });
    paper = (await createTemplate(t.maker, { name: "ZZ UX TEST Agreement of both", category: "RESOLUTION", pageSize: "A4", contentJson: { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "{{company.name}} agrees." }] }, sign("one", "directors", "Director"), sign("two", "shareholders", "Shareholder")] } })).value;
  }, 60_000);
  afterAll(() => deleteTestWorkspace(db, t.ws.id));

  const join = async () => (await joinSamePerson(ctx, { companyId, keys })).joinId;
  async function draft(sendKey: string) {
    const made = await driver.make([paper], [t.companies[1]!], sendKey);
    const first = await makeBatchEnvelope(ctx, driver.input(made, 0, [t.companies[1]!]));
    if (first.status === "changed") await makeBatchEnvelope(ctx, driver.input(made, 0, [t.companies[1]!], { seal: first.seal }));
    return (await driver.envelopes()).find(({ documents }) => documents.some(({ generatedDocumentId }) => generatedDocumentId === made.drafts[0]!.id))!;
  }
  const problems = async (envelopeId: string) => (await validateEnvelopeForSend(ctx, { envelopeId })).problems.map(({ code }) => code);

  it("Undo names them, and each asks who signs the second block before it is sent", async () => {
    const before = await draft("zz-parted-1");
    expect(before.recipients.filter(({ type }) => type === "SIGNER")).toHaveLength(2);
    const joinId = await join();
    const one = await draft("zz-parted-2");
    const signers = one.recipients.filter(({ type }) => type === "SIGNER");
    expect(signers).toHaveLength(1);
    expect(await problems(one.id)).toEqual([]);

    expect(await undoSamePerson(ctx, { companyId, joinId })).toMatchObject({ draftCount: 1, drafts: [{ id: one.id, title: one.title }] });
    expect(await problems(one.id)).toEqual(["SIGNER_UNSURE"]);
    await expect(sendEnvelope(ctx, { envelopeId: one.id })).rejects.toThrow("the company’s record has two people");
    const blocks = await loadSignatureBlocks(ctx, one.id);
    expect(blocks.map(({ who, again }) => [who, again])).toEqual([[expect.stringContaining("Shareholder"), true]]);

    // One person again: nothing to ask. Taken apart once more: asked again.
    const again = await join();
    expect(await problems(one.id)).toEqual([]);
    await undoSamePerson(ctx, { companyId, joinId: again });
    expect(await problems(one.id)).toEqual(["SIGNER_UNSURE"]);

    // Somebody says that the signer signs there too, and it goes.
    const fields = one.fieldDefinitions.map((field) => ({ envelopeDocumentId: field.documentId, recipientId: field.recipientId, page: field.pageNumber, x: field.xPercent, y: field.yPercent, width: field.widthPercent, height: field.heightPercent, type: field.type, label: field.label, required: field.required }));
    await setEnvelopeFields(ctx, { envelopeId: one.id, fields });
    expect(await problems(one.id)).toEqual(["SIGNER_UNSURE"]);
    await setEnvelopeFields(ctx, { envelopeId: one.id, fields: fields.map((field) => (blocks[0]!.lines.some(({ rect, page }) => page === field.page && Math.abs(rect.y - field.y) < 1e-6 && Math.abs(rect.x - field.x) < 1e-6) ? { ...field, chosen: true } : field)) });
    expect(await problems(one.id)).toEqual([]);
    await sendEnvelope(ctx, { envelopeId: one.id });

    // One that is sent is not named, nor one whose two signers were always two.
    const last = await join();
    expect(await undoSamePerson(ctx, { companyId, joinId: last })).toMatchObject({ draftCount: 0, drafts: [] });
  }, 240_000);

  it("somebody who may not read envelopes is told how many", async () => {
    const joinId = await join();
    await draft("zz-parted-3");
    const [user, role] = [await makeUser(), await makeRole(t.ws.id, [["companies", "READ"], ["companies", "UPDATE"]])];
    await makeMembership(user.id, t.ws.id, role.id);
    expect(await undoSamePerson({ ...personCtx(user.id, t.ws.id, role.id), actorName: user.name }, { companyId, joinId })).toMatchObject({ draftCount: 1, drafts: [] });
  }, 120_000);
});
