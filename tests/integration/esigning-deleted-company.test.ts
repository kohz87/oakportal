import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { ConflictError, ValidationError } from "@/lib/errors";
import { restoreCompany } from "@/server/companies/restore-company";
import { softDeleteCompany } from "@/server/companies/soft-delete-company";
import { sendEnvelope } from "@/server/esigning/send-envelope";
import { validateEnvelopeForSend } from "@/server/esigning/validate-envelope-for-send";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeVaultUser } from "./helpers/make-vault-user";
import { sentFieldEnvelope } from "./helpers/sent-field-envelope";
import { SIGNING_GRANTS, SIGNING_ORIGIN } from "./helpers/signing-constants";
import { waitForLock } from "./helpers/wait-for-lock";

// A draft whose company is deleted, before or while it is sent: nobody ever gets a live link for a deleted company. Made-up companies only.
const SAID = "The company of this envelope has been deleted. Restore the company, or choose another one, before sending.";
const workspaces: string[] = [];

beforeAll(() => {
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  process.env.APP_PUBLIC_URL = SIGNING_ORIGIN;
});
afterAll(async () => {
  delete process.env.APP_PUBLIC_URL;
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

async function draft(label: string) {
  const staff = await makeVaultUser(label, [...SIGNING_GRANTS, ["companies", "READ"], ["companies", "UPDATE"], ["companies", "DELETE"]]);
  workspaces.push(staff.workspaceId);
  const { envelopeId } = await sentFieldEnvelope(staff, { order: "PARALLEL", documents: [{ name: "ZZ Letter.pdf" }], signers: [{ name: "ZZ Ravi" }], fields: [{ signer: 0, doc: 0, type: "SIGNATURE" }], draft: true });
  return { staff, envelopeId, companyId: staff.company.id };
}
const linksOf = (envelopeId: string) => db.esigningEnvelopeRecipient.count({ where: { envelopeId, accessTokenHash: { not: null } } });
const statusOf = async (id: string) => (await db.esigningEnvelope.findUniqueOrThrow({ where: { id } })).status;

describe("sending a draft of a deleted company", () => {
  it("is refused and gives no link, says why in the check before it, and works again once the company is restored", async () => {
    const t = await draft("deleted-company");
    await softDeleteCompany(t.staff.ctx, { companyId: t.companyId });
    expect((await validateEnvelopeForSend(t.staff.ctx, { envelopeId: t.envelopeId })).problems).toEqual([{ code: "COMPANY_DELETED", message: SAID }]);
    const sending = sendEnvelope(t.staff.ctx, { envelopeId: t.envelopeId });
    await expect(sending).rejects.toBeInstanceOf(ValidationError);
    await expect(sending).rejects.toThrow(SAID);
    expect([await statusOf(t.envelopeId), await linksOf(t.envelopeId)]).toEqual(["DRAFT", 0]);
    await restoreCompany(t.staff.ctx, { companyId: t.companyId });
    expect((await sendEnvelope(t.staff.ctx, { envelopeId: t.envelopeId })).links).toHaveLength(1);
  });

  it("is refused when the company is deleted in the same moment", async () => {
    const t = await draft("deleted-meanwhile");
    let sending: Promise<unknown> = Promise.resolve();
    await db.$transaction(async (tx) => {
      await tx.company.update({ where: { id: t.companyId }, data: { deletedAt: new Date() } });
      sending = sendEnvelope(t.staff.ctx, { envelopeId: t.envelopeId }).then(() => "sent", (err: unknown) => err);
      await waitForLock(tx).catch(() => undefined);
    });
    const ended = await sending;
    expect(ended).toBeInstanceOf(ConflictError);
    expect((ended as Error).message).toBe(SAID);
    expect([await statusOf(t.envelopeId), await linksOf(t.envelopeId)]).toEqual(["DRAFT", 0]);
  });

  it("stops the delete when the send came first in the same moment", async () => {
    const t = await draft("sent-meanwhile");
    let deleting: Promise<unknown> = Promise.resolve();
    await db.$transaction(async (tx) => {
      // As a send leaves it: the company's row held, the envelope sent and not yet saved.
      await tx.$queryRaw`SELECT "id" FROM "Company" WHERE "id" = ${t.companyId} FOR SHARE`;
      await tx.esigningEnvelope.update({ where: { id: t.envelopeId }, data: { status: "SENT" } });
      deleting = softDeleteCompany(t.staff.ctx, { companyId: t.companyId }).then(() => "deleted", (err: unknown) => err);
      await waitForLock(tx);
    });
    expect(await deleting).toBeInstanceOf(ConflictError);
    expect((await db.company.findUniqueOrThrow({ where: { id: t.companyId } })).deletedAt).toBeNull();
  });
});
