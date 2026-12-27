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
import { loadEnvelopeView } from "@/app/(staff)/documents/esigning/new/_data/load-envelope-view";
import { joinSamePerson } from "@/server/companies/same-person/join-same-person";
import { loadSamePerson } from "@/server/companies/same-person/load-same-person";
import { undoSamePerson } from "@/server/companies/same-person/undo-same-person";
import { confirmSigners } from "@/server/esigning/confirm-signers";
import { sendEnvelope } from "@/server/esigning/send-envelope";
import { setEnvelopeFields } from "@/server/esigning/set-envelope-fields";
import { setEnvelopeRecipients } from "@/server/esigning/set-envelope-recipients";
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

const NAME = "ZZ Tan Siti";

// Counterexamples found (review, S11 and S12): a draft made while two entries were one said nothing after Undo; then Undo wiped who was chosen and stopped drafts it had nothing to do with.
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

  const joined = async (who = ctx) => (await loadSamePerson(who, { companyId })).joined;
  const lineOf = async (envelopeId: string) => (await loadEnvelopeView(ctx, envelopeId)).partedSigners;

  it("are named before Undo, keep who was chosen, are sent as they are, and say that the signer is two now until somebody looked", async () => {
    const before = await draft("zz-parted-1");
    const needs = await problems(before.id);
    const joinId = await join();
    const one = await draft("zz-parted-2");
    expect(one.recipients.filter(({ type }) => type === "SIGNER")).toHaveLength(1);
    // Somebody says who signs, on every line.
    const fields = one.fieldDefinitions.map((field) => ({ envelopeDocumentId: field.documentId, recipientId: field.recipientId, page: field.pageNumber, x: field.xPercent, y: field.yPercent, width: field.widthPercent, height: field.heightPercent, type: field.type, label: field.label, required: field.required, chosen: true }));
    await setEnvelopeFields(ctx, { envelopeId: one.id, fields });
    const { metadata } = await db.esigningEnvelope.findUniqueOrThrow({ where: { id: one.id } });
    expect(Object.keys((metadata as { chosenSigners: object }).chosenSigners).length).toBeGreaterThan(1);

    // The draft from before the join is not named.
    expect(await joined()).toEqual([{ joinId, name: NAME, drafts: [{ id: one.id, title: one.title }] }]);
    expect(await lineOf(one.id)).toEqual([]);
    await undoSamePerson(ctx, { companyId, joinId });
    expect((await db.esigningEnvelope.findUniqueOrThrow({ where: { id: one.id } })).metadata).toEqual(metadata);
    expect([await problems(before.id), await problems(one.id), await loadSignatureBlocks(ctx, one.id)]).toEqual([needs, [], []]);
    expect([await lineOf(before.id), await lineOf(one.id)]).toEqual([[], [NAME]]);

    // One person again: the line would not be true.
    const again = await join();
    expect(await lineOf(one.id)).toEqual([]);
    await undoSamePerson(ctx, { companyId, joinId: again });
    expect(await lineOf(one.id)).toEqual([NAME]);
    await confirmSigners(ctx, { envelopeId: one.id });
    expect(await lineOf(one.id)).toEqual([]);
    await sendEnvelope(ctx, { envelopeId: one.id });
    await join();
    expect((await joined())[0]!.drafts).toEqual([]);
  }, 240_000);

  it("the line goes when the signers are saved; somebody who may not read envelopes is told how many, and may not confirm", async () => {
    const { joinId } = (await joined())[0]!;
    const one = await draft("zz-parted-3");
    const [user, role] = [await makeUser(), await makeRole(t.ws.id, [["companies", "READ"], ["companies", "UPDATE"]])];
    await makeMembership(user.id, t.ws.id, role.id);
    const other = { ...personCtx(user.id, t.ws.id, role.id), actorName: user.name };
    expect((await joined(other))[0]!.drafts).toEqual([{ id: "", title: "" }]);
    await undoSamePerson(other, { companyId, joinId });
    await expect(confirmSigners(other, { envelopeId: one.id })).rejects.toThrow("permission");
    expect(await lineOf(one.id)).toHaveLength(1);
    const recipients = one.recipients.map(({ id, type, name, email }, at) => ({ id, type, name: name + (at === 0 ? " Two" : ""), email: email ?? undefined }));
    await setEnvelopeRecipients(ctx, { envelopeId: one.id, signingOrder: "PARALLEL", recipients });
    expect(await lineOf(one.id)).toEqual([]);
  }, 120_000);
});
