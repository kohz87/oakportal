// The review step greets a shared address by the same name as the completion mail: both load people by signing step first.
import "./load-test-env";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { addEnvelopeDocument } from "@/server/esigning/add-envelope-document";
import { createEnvelopeDraft } from "@/server/esigning/create-envelope-draft";
import { loadOutboundPlan } from "@/server/esigning/load-outbound-plan";
import { setEnvelopeRecipients } from "@/server/esigning/set-envelope-recipients";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makePdfBytes } from "./helpers/make-pdf-bytes";
import { makeVaultUser } from "./helpers/make-vault-user";
import { SIGNING_GRANTS } from "./helpers/signing-constants";

let storageDir: string;
let staff: Awaited<ReturnType<typeof makeVaultUser>>;

beforeAll(async () => {
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-outbound-order-"));
  process.env.STORAGE_PATH = storageDir;
  process.env.MAIL_MODE = "outbox";
  staff = await makeVaultUser("esign-outbound-order", SIGNING_GRANTS);
});

afterAll(async () => {
  await deleteTestWorkspace(db, staff.workspaceId);
  await rm(storageDir, { recursive: true, force: true });
});

describe("loadOutboundPlan", () => {
  it("names the signer, not an earlier-saved CC person, for an address they share", async () => {
    const { envelopeId } = await createEnvelopeDraft(staff.ctx, { title: "Share transfer 2026", companyId: staff.company.id });
    const doc = await addEnvelopeDocument(staff.ctx, {
      envelopeId,
      source: { kind: "UPLOAD", file: { name: "Share transfer.pdf", bytes: await makePdfBytes(["Made-up share transfer text"]) } },
    });
    await setEnvelopeRecipients(staff.ctx, {
      envelopeId,
      signingOrder: "SEQUENTIAL",
      recipients: [{ name: "Mei Ling Tan", email: "office@kopi.example", type: "SIGNER", documentIds: [doc.envelopeDocumentId], order: 1 }],
    });
    // Saved before the signer, as a CC added first would be.
    await db.esigningEnvelopeRecipient.create({
      data: {
        workspaceId: staff.workspaceId, envelopeId, type: "CC", name: "Arun Nair", email: "office@kopi.example", colorTag: "#1f4d3f", createdAt: new Date(Date.now() - 60_000),
      },
    });
    const { people } = await loadOutboundPlan(staff.ctx, { envelopeId });
    // The sender's own mail is left aside; the shared address has one.
    const completion = people.filter((person) => person.key !== "sender").flatMap((person) => person.previews).filter((preview) => preview.label === "Completion");
    expect(completion).toHaveLength(1);
    expect(completion[0]?.text.startsWith("Hello Mei Ling Tan,")).toBe(true);
  });
});
