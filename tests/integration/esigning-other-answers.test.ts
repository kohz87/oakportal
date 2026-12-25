import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { otherSignatureMarks } from "@/app/(public)/s/[token]/_lib/other-signature-marks";
import { loadOtherSignatureFile } from "@/server/esigning/public/load-other-signature-file";
import { loadOtherSignatures } from "@/server/esigning/public/load-other-signatures";
import { othersFilledWords } from "@/server/esigning/public/others-filled-words";
import { othersStillFilling } from "@/server/esigning/public/others-still-filling";
import { saveDraftAnswers } from "@/server/esigning/public/save-draft-answers";
import { voidEnvelope } from "@/server/esigning/void-envelope";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeVaultUser } from "./helpers/make-vault-user";
import { sentFieldEnvelope } from "./helpers/sent-field-envelope";
import { SIGNING_GRANTS, SIGNING_ORIGIN } from "./helpers/signing-constants";

// What earlier signers typed, ticked and dated, as a later signer is shown it: the same words the signed PDF prints, on the documents this signer may
// see and no others. Made-up people and answers only.
let staff: Awaited<ReturnType<typeof makeVaultUser>>;

beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  process.env.APP_PUBLIC_URL = SIGNING_ORIGIN;
  staff = await makeVaultUser("other-answers", SIGNING_GRANTS);
});
afterAll(async () => {
  delete process.env.APP_PUBLIC_URL;
  await deleteTestWorkspace(db, staff.workspaceId);
});

// Ravi signs both documents, Mei only the first, one after the other.
const twoInTurn = () =>
  sentFieldEnvelope(staff, {
    order: "SEQUENTIAL",
    documents: [{ name: "ZZ Fee letter.pdf" }, { name: "ZZ Private deed.pdf" }],
    signers: [{ name: "ZZ Ravi" }, { name: "ZZ Mei" }],
    fields: [
      { signer: 0, doc: 0, type: "SIGNATURE" },
      { signer: 0, doc: 0, type: "TEXT", label: "Secret label" },
      { signer: 0, doc: 0, type: "CHECKBOX", label: "Ticked" },
      { signer: 0, doc: 0, type: "CHECKBOX", label: "Left open", required: false },
      { signer: 0, doc: 0, type: "TEXT", label: "Left empty", required: false },
      { signer: 0, doc: 0, type: "DATE_SIGNED", label: "Day" },
      { signer: 0, doc: 1, type: "SIGNATURE" },
      { signer: 0, doc: 1, type: "TEXT", label: "Deed" },
      { signer: 1, doc: 0, type: "SIGNATURE" },
    ],
  });
const RAVI = { "Secret label": "S$5,000", Ticked: "on", Deed: "Only for Ravi" };

describe("what earlier signers entered, on a later signer's page", () => {
  it("shows the final text, tick and date in place, on this signer's documents only", async () => {
    const t = await twoInTurn();
    const seenBy = { recipientId: t.signerIds[1]!, accessVerified: true, now: new Date() };
    expect(await loadOtherSignatures(t.ctxOf(1), seenBy)).toEqual([]);
    await t.consent(0);
    await t.sign(0, RAVI);
    // Nothing before Mei has agreed.
    expect(await loadOtherSignatures(t.ctxOf(1), seenBy)).toEqual([]);
    await t.consent(1);

    const rows = await loadOtherSignatures(t.ctxOf(1), seenBy);
    const text = rows.filter((row) => row.kind === "text");
    const { signedAt } = await db.esigningEnvelopeRecipient.findUniqueOrThrow({ where: { id: t.signerIds[0]! } });
    const day = (await db.esigningDocumentFieldValue.findFirstOrThrow({ where: { fieldDefinitionId: t.fieldId("Day") } })).value;
    expect(signedAt).not.toBeNull();
    expect(Object.fromEntries(text.map((row) => [row.fieldId, row.text]))).toEqual({ [t.fieldId("Secret label")]: "S$5,000", [t.fieldId("Ticked")]: "X", [t.fieldId("Day")]: day });
    expect(rows.filter((row) => row.kind === "signature")).toHaveLength(1);
    expect(new Set(rows.map((row) => row.documentId))).toEqual(new Set([t.documentIds[0]]));

    // The browser gets the words and who wrote them, and neither the other document, the name of a box, nor an address for a text box.
    const sent = JSON.stringify(otherSignatureMarks(rows, "tok"));
    expect(sent).toContain("S$5,000");
    expect(sent).not.toContain("Only for Ravi");
    expect(sent).not.toContain("Secret label");
    expect(sent).not.toContain("/signatures/" + t.fieldId("Secret label"));
    expect(await loadOtherSignatureFile(t.ctxOf(1), { ...seenBy, fieldId: t.fieldId("Secret label") })).toBeNull();

    await voidEnvelope(staff.ctx, { envelopeId: t.envelopeId });
    expect(await loadOtherSignatures(t.ctxOf(1), seenBy)).toEqual([]);
  });

  it("never shows what somebody has only saved and not signed", async () => {
    const t = await sentFieldEnvelope(staff, {
      order: "PARALLEL",
      documents: [{ name: "ZZ Shared.pdf" }],
      signers: [{ name: "ZZ Ravi" }, { name: "ZZ Mei" }],
      fields: [
        { signer: 0, doc: 0, type: "SIGNATURE" },
        { signer: 0, doc: 0, type: "TEXT", label: "Fee" },
        { signer: 1, doc: 0, type: "SIGNATURE" },
      ],
    });
    await t.consent(0);
    await t.consent(1);
    await saveDraftAnswers(t.ctxOf(0), {
      envelopeId: t.envelopeId, recipientId: t.signerIds[0]!, accessVerified: true, revision: 1, fields: { [t.fieldId("Fee")]: "Half typed" }, signature: undefined, initials: undefined, now: new Date(),
    });
    expect(await loadOtherSignatures(t.ctxOf(1), { recipientId: t.signerIds[1]!, accessVerified: true, now: new Date() })).toEqual([]);
  });

  it("says that others may still fill in boxes while somebody signs at the same time on a shared document, and stops when they have signed", async () => {
    const t = await sentFieldEnvelope(staff, {
      order: "PARALLEL",
      documents: [{ name: "ZZ Shared.pdf" }, { name: "ZZ Ravi and Lim.pdf" }],
      signers: [{ name: "ZZ Ravi" }, { name: "ZZ Mei" }, { name: "ZZ Lim" }],
      fields: [
        { signer: 0, doc: 0, type: "SIGNATURE" },
        { signer: 0, doc: 0, type: "CHECKBOX", label: "Agreed" },
        { signer: 1, doc: 0, type: "SIGNATURE" },
        { signer: 2, doc: 1, type: "SIGNATURE" },
      ],
    });
    const asked = (signer: number, doc: number) => othersStillFilling(t.ctxOf(signer), { envelopeId: t.envelopeId, recipientId: t.signerIds[signer]!, documentIds: [t.documentIds[doc]!] });
    // Mei shares the first document with Ravi, who has a box to tick; Ravi shares it with Mei, who only signs; Lim's document has no such box.
    expect([await asked(1, 0), await asked(0, 0), await asked(2, 1)]).toEqual([true, false, false]);
    await t.consent(0);
    await t.sign(0, { Agreed: "on" });
    expect(await asked(1, 0)).toBe(false);
  });

  it("says nothing of the sort when the others only come later", async () => {
    const t = await sentFieldEnvelope(staff, {
      order: "SEQUENTIAL",
      documents: [{ name: "ZZ In turn.pdf" }],
      signers: [{ name: "ZZ Ravi" }, { name: "ZZ Mei" }],
      fields: [
        { signer: 0, doc: 0, type: "SIGNATURE" },
        { signer: 1, doc: 0, type: "SIGNATURE" },
        { signer: 1, doc: 0, type: "TEXT", label: "Fee" },
      ],
    });
    expect(await othersStillFilling(t.ctxOf(0), { envelopeId: t.envelopeId, recipientId: t.signerIds[0]!, documentIds: t.documentIds })).toBe(false);
  });
});

describe("whether others filled in words", () => {
  it("counts signed answers on this signer's documents only", async () => {
    const t = await sentFieldEnvelope(staff, {
      order: "PARALLEL",
      documents: [{ name: "ZZ Fee letter.pdf" }, { name: "ZZ Private deed.pdf" }],
      signers: [{ name: "ZZ Ravi" }, { name: "ZZ Mei" }],
      fields: [
        { signer: 0, doc: 0, type: "SIGNATURE" },
        { signer: 0, doc: 1, type: "SIGNATURE" },
        // The date of signing is part of a signature, so it keeps no one from signing with one press.
        { signer: 0, doc: 0, type: "DATE_SIGNED", label: "Day" },
        { signer: 0, doc: 1, type: "TEXT", label: "Deed" },
        { signer: 1, doc: 0, type: "SIGNATURE" },
      ],
    });
    const asks = (doc: number) => othersFilledWords(t.ctxOf(1), { envelopeId: t.envelopeId, recipientId: t.signerIds[1]!, documentIds: [t.documentIds[doc]!] });
    await t.consent(0);
    await saveDraftAnswers(t.ctxOf(0), { envelopeId: t.envelopeId, recipientId: t.signerIds[0]!, accessVerified: true, revision: 1, fields: { [t.fieldId("Deed")]: "Only for Ravi" }, signature: undefined, initials: undefined, now: new Date() });
    expect([await asks(0), await asks(1)]).toEqual([false, false]);
    await t.sign(0, { Deed: "Only for Ravi" });
    expect([await asks(0), await asks(1)]).toEqual([false, true]);
    // Their own words are not somebody else's.
    expect(await othersFilledWords(t.ctxOf(0), { envelopeId: t.envelopeId, recipientId: t.signerIds[0]!, documentIds: t.documentIds })).toBe(false);
  });
});
