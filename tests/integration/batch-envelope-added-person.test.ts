import "./load-test-env";
import { existsSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import { chromePath } from "@/lib/pdf/chrome-path";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { sendEnvelope } from "@/server/esigning/send-envelope";
import { suggestSignatureFields } from "@/server/esigning/suggest-signature-fields";
import { makeBatchEnvelope } from "@/server/generation/signing/make-batch-envelope";
import { createTemplate } from "@/server/templates/create-template";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeSigningBatchFixture } from "./helpers/make-signing-batch-fixture";
import { signingBatchDriver } from "./helpers/signing-batch-driver";

// The mail that would go out, instead of a mail server.
const mail = vi.hoisted(() => ({ sent: [] as { to: unknown; subject?: string }[] }));
vi.mock("@/lib/mail/send-mail", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/mail/send-mail")>()),
  sendMail: async (_ctx: unknown, message: { to: unknown; subject?: string }) => {
    mail.sent.push(message);
    return { id: "outbox-1", mode: "outbox" };
  },
}));

describe.skipIf(!existsSync(chromePath()))("an envelope of documents whose people were changed by hand", () => {
  let t: Awaited<ReturnType<typeof makeSigningBatchFixture>>;
  beforeAll(async () => {
    process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
    t = await makeSigningBatchFixture("envelope-added");
  }, 60_000);
  afterAll(() => deleteTestWorkspace(db, t.ws.id));
  const driver = signingBatchDriver(() => t.sender, () => t.ws.id);

  // Regression: somebody added by hand to a document without a signature block was no signer of its envelope.
  it("goes to whoever was added, and not to whoever was taken out", async () => {
    const line = (text: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text }] });
    const { value: notice } = await createTemplate(t.maker, { name: "ZZ UX TEST Notice without a block", category: "RESOLUTION", pageSize: "A4", contentJson: { type: "doc", content: [line("{{company.name}}"), { type: "oakSection", attrs: { ...newSectionAttrs("who", "Secretary", "required"), repeat: "officers", posts: ["secretary"] }, content: [line("{{officer.name}}"), line("______________")] }] } });
    const outside = await db.contact.create({ data: { workspaceId: t.ws.id, fullName: "ZZ UX TEST Outside", contactType: "INDIVIDUAL" } });
    await db.contactDetail.create({ data: { workspaceId: t.ws.id, contactId: outside.id, detailType: "EMAIL", value: "zz.outside@example.com", isPrimary: true } });
    const company = t.companies[0]!;
    const [siti, wei, mei] = await Promise.all(["ZZ Tan Siti", "ZZ Lim Wei", "ZZ Ong Mei"].map((name) => db.companyOfficer.findFirstOrThrow({ where: { companyId: company.id, name } })));
    expect(wei!.name).toBe("ZZ Lim Wei");
    const made = await driver.make([t.papers, notice], [company], "zz-added-person", {}, undefined, { "repeat.directors": ["contact:" + siti!.contactId, "contact:" + mei!.contactId], "repeat.officers.secretary": ["added:contact:" + outside.id] });
    const envelope = await makeBatchEnvelope(t.sender, driver.input(made, 0, [company]));
    expect([envelope.status, envelope.notice]).toEqual(["ready", ""]);
    const [row] = await driver.envelopes();
    const people = ["ZZ Ong Mei", "ZZ Tan Siti", "ZZ UX TEST Outside"];
    expect(row!.recipients.map(({ name }) => name).sort()).toEqual(people);
    if (new Set(row!.fieldDefinitions.map(({ recipientId }) => recipientId)).size < 3) await suggestSignatureFields(t.sender, { envelopeId: row!.id });
    mail.sent.length = 0;
    await sendEnvelope(t.sender, { envelopeId: row!.id });
    await vi.waitFor(async () => {
      const waiting = await db.esigningEmailDelivery.findMany({ where: { workspaceId: t.ws.id } });
      expect(JSON.stringify([waiting, mail.sent])).toContain("zz.outside@example.com");
    }, 15_000);
    const all = JSON.stringify([await db.esigningEmailDelivery.findMany({ where: { workspaceId: t.ws.id } }), mail.sent]);
    for (const address of ["zz.outside@example.com", "zz.tan.siti@example.com", "zz.ong.mei@example.com"]) expect(all).toContain(address);
    expect(all).not.toContain("zz.lim.wei@example.com");
  }, 120_000);
});
