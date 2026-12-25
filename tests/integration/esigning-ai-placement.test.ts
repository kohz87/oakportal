import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { encryptText } from "@/lib/crypto/encrypt-text";
import { addEnvelopeDocument } from "@/server/esigning/add-envelope-document";
import { autoPlaceSignatureFields } from "@/server/esigning/auto-place-signature-fields";
import { createEnvelopeDraft } from "@/server/esigning/create-envelope-draft";
import { setEnvelopeRecipients } from "@/server/esigning/set-envelope-recipients";
import { suggestSignatureFields } from "@/server/esigning/suggest-signature-fields";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makePdfBytes } from "./helpers/make-pdf-bytes";
import { makeVaultUser } from "./helpers/make-vault-user";
import { SIGNING_GRANTS } from "./helpers/signing-constants";

const mocks = vi.hoisted(() => ({ ctx: null as unknown, complete: vi.fn() }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => mocks.ctx }));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
// No network: the provider is a mock whose reply each test sets.
vi.mock("@/lib/ai/openrouter-provider", () => ({
  createOpenRouterProvider: () => ({ id: "openrouter", complete: mocks.complete }),
}));

const NOTE_OK = "Placed 4 fields; check them before sending.";
const ANA = "ZZ UX TEST Ana";
const BEN = "ZZ UX TEST Ben";

let staff: Awaited<ReturnType<typeof makeVaultUser>>;
let ctx: Ctx;
let connectorId: string;

// Made-up page text: a signature block near the bottom of a one-page document.
const reply = (fields: unknown[]) => ({ text: JSON.stringify({ fields }), model: "example/model-b" });
const goodFields = [
  { document: "D1", signer: "S1", page: 1, x: 72, y: 640 },
  { document: "D1", signer: "S2", page: 1, x: 72, y: 700 },
];

async function setConnector(enabled: boolean) {
  await db.connector.update({ where: { id: connectorId }, data: { status: enabled ? "ENABLED" : "DISABLED" } });
}

async function draft(pageTexts: string[] = ["ZZ UX TEST signature block"]) {
  const { envelopeId } = await createEnvelopeDraft(ctx, { title: "ZZ UX TEST Board pack", companyId: staff.company.id });
  await addEnvelopeDocument(ctx, {
    envelopeId,
    source: { kind: "UPLOAD", file: { name: "ZZ UX TEST.pdf", bytes: await makePdfBytes(pageTexts) } },
  });
  await setEnvelopeRecipients(ctx, {
    envelopeId,
    signingOrder: "PARALLEL",
    recipients: [ANA, BEN].map((name) => ({
      name,
      email: name.toLowerCase().replace(/\s+/g, ".") + "@example.com",
      type: "SIGNER" as const,
      documentIds: [],
    })),
  });
  return envelopeId;
}

async function fieldsOf(envelopeId: string) {
  return db.esigningDocumentFieldDefinition.findMany({ where: { envelopeId }, orderBy: { sortOrder: "asc" } });
}

beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  staff = await makeVaultUser("ai-placement", SIGNING_GRANTS);
  ctx = staff.ctx;
  mocks.ctx = staff.ctx;
  const connector = await db.connector.create({
    data: {
      workspaceId: staff.workspaceId,
      type: "AI",
      name: "ZZ UX TEST AI",
      provider: "openrouter",
      isDefault: true,
      status: "ENABLED",
      configEncrypted: encryptText(
        JSON.stringify({
          provider: "openrouter",
          apiKey: "test-key-not-real",
          defaultModel: "example/model-a",
          purposeModels: { "signature-placement": "example/model-b" },
        }),
      ),
    },
  });
  connectorId = connector.id;
});

afterAll(async () => {
  if (staff) await deleteTestWorkspace(db, staff.workspaceId);
});

describe("AI signature placement (step 3 Auto-place signature block)", () => {
  it("a good reply places the fields for the right signers, with dates, and reports them", { timeout: 120_000 }, async () => {
    mocks.complete.mockReset();
    mocks.complete.mockResolvedValue(reply(goodFields));
    const envelopeId = await draft();
    const result = await suggestSignatureFields(ctx, { envelopeId });
    expect(result).toEqual({ count: 4, notice: NOTE_OK });
    const fields = await fieldsOf(envelopeId);
    expect(fields.filter((field) => field.type === "SIGNATURE")).toHaveLength(2);
    expect(fields.filter((field) => field.type === "DATE_SIGNED")).toHaveLength(2);
    expect(fields.every((field) => field.pageNumber === 1)).toBe(true);
    // Each signer's boxes are where the reply put that signer: S1 is Ana (x 72, y 640 of A4), S2 is Ben (y 700).
    const signers = await db.esigningEnvelopeRecipient.findMany({ where: { envelopeId } });
    for (const [name, y] of [[ANA, 640 / 842], [BEN, 700 / 842]] as const) {
      const id = signers.find((signer) => signer.name === name)!.id;
      const own = fields.filter((field) => field.recipientId === id);
      const signature = own.find((field) => field.type === "SIGNATURE")!;
      const date = own.find((field) => field.type === "DATE_SIGNED")!;
      expect(Number(signature.xPercent)).toBeCloseTo(72 / 595, 3);
      expect(Number(signature.yPercent)).toBeCloseTo(y, 3);
      expect(Number(date.yPercent)).toBeCloseTo(y, 3);
      expect(Number(date.xPercent)).toBeGreaterThan(Number(signature.xPercent) + Number(signature.widthPercent));
    }
    const placedAudit = await db.auditLog.findFirstOrThrow({ where: { resourceId: envelopeId, action: "ESIGNING_FIELDS_AUTO_PLACED" } });
    expect(JSON.stringify(placedAudit)).toContain("Placed 4 fields suggested by AI");
    const recipientRows = await db.esigningRecipientDocument.findMany({ where: { recipient: { envelopeId } } });
    expect(recipientRows.length).toBeGreaterThan(0);
  });

  it("uses the purpose's own model and sends no email address, envelope id or recipient id", { timeout: 120_000 }, async () => {
    mocks.complete.mockReset();
    mocks.complete.mockResolvedValue(reply(goodFields));
    const envelopeId = await draft();
    await suggestSignatureFields(ctx, { envelopeId });
    const request = mocks.complete.mock.calls[0]![0] as { model: string; messages: { content: string }[] };
    expect(request.model).toBe("example/model-b");
    const sent = JSON.stringify(request.messages);
    expect(sent).toContain(ANA);
    expect(sent).not.toMatch(/@/);
    expect(sent).not.toContain(envelopeId);
    for (const signer of await db.esigningEnvelopeRecipient.findMany({ where: { envelopeId } })) expect(sent).not.toContain(signer.id);
  });

  it("the audit entry holds counts, not the page text or names", { timeout: 120_000 }, async () => {
    mocks.complete.mockReset();
    mocks.complete.mockResolvedValue(reply(goodFields));
    const envelopeId = await draft(["ZZ UX TEST page text only"]);
    await suggestSignatureFields(ctx, { envelopeId });
    const rows = await db.auditLog.findMany({
      where: { workspaceId: staff.workspaceId, action: "ESIGNING_AI_PLACEMENT_REQUESTED", resourceId: envelopeId },
    });
    expect(rows).toHaveLength(1);
    const json = JSON.stringify(rows[0]);
    expect(json).toMatch(/"documents":1\b/);
    expect(json).toMatch(/"pages":1\b/);
    expect(json).toMatch(/"characters":[1-9]\d*/);
    expect(json).toMatch(/"signers":2\b/);
    expect(json).not.toContain("ZZ UX TEST page text only");
    expect(json).not.toContain(ANA);
  });

  it("bad JSON falls back to the standard placement and says so", { timeout: 120_000 }, async () => {
    mocks.complete.mockReset();
    mocks.complete.mockResolvedValue({ text: "I cannot do that", model: "example/model-b" });
    const envelopeId = await draft();
    const result = await suggestSignatureFields(ctx, { envelopeId });
    expect(result.notice).toContain("The AI suggested no usable places, so the standard placement was used.");
    expect(result.count).toBe(4);
  });

  it("out-of-page boxes and an unknown signer are dropped, then the fallback runs", { timeout: 120_000 }, async () => {
    mocks.complete.mockReset();
    mocks.complete.mockResolvedValue(
      reply([
        { document: "D1", signer: "S1", page: 1, x: 900, y: 640 },
        { document: "D1", signer: "S1", page: 1, x: 72, y: 900 },
        { document: "D1", signer: "S9", page: 1, x: 72, y: 640 },
      ]),
    );
    const envelopeId = await draft();
    const result = await suggestSignatureFields(ctx, { envelopeId });
    expect(result.notice).toContain("suggested no usable places");
  });

  it("one good and one bad proposal: only the good one is saved, and no fallback runs", { timeout: 120_000 }, async () => {
    mocks.complete.mockReset();
    mocks.complete.mockResolvedValue(reply([goodFields[0], { document: "D1", signer: "S2", page: 9, x: 72, y: 640 }]));
    const envelopeId = await draft();
    const result = await suggestSignatureFields(ctx, { envelopeId });
    expect(result.count).toBe(2);
    expect(result.notice).toContain("still need a signature field");
    expect(result.notice).not.toContain("standard placement");
  });

  it("a provider error falls back, and the error text does not reach the notice", { timeout: 120_000 }, async () => {
    mocks.complete.mockReset();
    mocks.complete.mockRejectedValue(new Error("ZZ UX TEST provider detail"));
    const envelopeId = await draft();
    const result = await suggestSignatureFields(ctx, { envelopeId });
    expect(result.notice).toContain("The AI could not be used, so the standard placement was used.");
    expect(result.notice).not.toContain("provider detail");
  });

  it("no connector: the provider is not called, the standard placement runs and says why", { timeout: 120_000 }, async () => {
    mocks.complete.mockReset();
    await setConnector(false);
    try {
      const envelopeId = await draft();
      const result = await suggestSignatureFields(ctx, { envelopeId });
      expect(mocks.complete).not.toHaveBeenCalled();
      expect(result.notice).toContain("No AI connector is set up");
      const audits = await db.auditLog.findMany({
        where: { workspaceId: staff.workspaceId, action: "ESIGNING_AI_PLACEMENT_REQUESTED", resourceId: envelopeId },
      });
      expect(audits).toHaveLength(0);
    } finally {
      await setConnector(true);
    }
  });

  it("the only enabled connector is used even when it is not marked default", { timeout: 120_000 }, async () => {
    mocks.complete.mockReset();
    mocks.complete.mockResolvedValue(reply(goodFields));
    await db.connector.update({ where: { id: connectorId }, data: { isDefault: false } });
    try {
      const envelopeId = await draft();
      const result = await suggestSignatureFields(ctx, { envelopeId });
      expect(mocks.complete).toHaveBeenCalledTimes(1);
      expect(result).toEqual({ count: 4, notice: NOTE_OK });
    } finally {
      await db.connector.update({ where: { id: connectorId }, data: { isDefault: true } });
    }
  });

  it("two enabled connectors and none the default: the provider is not called and the notice says to make one the default", { timeout: 120_000 }, async () => {
    mocks.complete.mockReset();
    const other = await db.connector.create({
      data: { workspaceId: staff.workspaceId, type: "AI", name: "ZZ UX TEST AI two", provider: "openrouter", isDefault: false, status: "ENABLED", configEncrypted: encryptText("{}") },
    });
    await db.connector.update({ where: { id: connectorId }, data: { isDefault: false } });
    try {
      const envelopeId = await draft();
      const result = await suggestSignatureFields(ctx, { envelopeId });
      expect(mocks.complete).not.toHaveBeenCalled();
      expect(result.notice).toContain("none is the default");
      expect(result.notice).toContain("Make default");
      expect(result.notice).not.toContain("No AI connector is set up");
      const audits = await db.auditLog.findMany({
        where: { workspaceId: staff.workspaceId, action: "ESIGNING_AI_PLACEMENT_REQUESTED", resourceId: envelopeId },
      });
      expect(audits).toHaveLength(0);
    } finally {
      await db.connector.update({ where: { id: connectorId }, data: { isDefault: true } });
      await db.connector.delete({ where: { id: other.id } });
    }
  });

  it("a scan with no text is not sent: the provider is not called", { timeout: 120_000 }, async () => {
    mocks.complete.mockReset();
    const envelopeId = await draft([""]);
    const result = await suggestSignatureFields(ctx, { envelopeId });
    expect(mocks.complete).not.toHaveBeenCalled();
    expect(result.notice).toContain("no readable text");
  });

  // It was sent and got boxes like any other, though nobody signs it.
  it("a document that only goes along to be read is not sent and gets no box, from the AI or from the standard placement", { timeout: 120_000 }, async () => {
    mocks.complete.mockReset();
    for (const answer of [reply(goodFields), { text: "I cannot do that", model: "example/model-b" }]) {
      mocks.complete.mockResolvedValue(answer);
      const envelopeId = await draft();
      const toRead = await addEnvelopeDocument(ctx, { envelopeId, toRead: true, source: { kind: "UPLOAD", file: { name: "ZZ UX TEST read.pdf", bytes: await makePdfBytes(["ZZ UX TEST only to read"]) } } });
      expect((await suggestSignatureFields(ctx, { envelopeId })).count).toBe(4);
      expect(JSON.stringify(mocks.complete.mock.calls)).not.toContain("only to read");
      const rows = await db.esigningEnvelopeDocument.findMany({ where: { envelopeId } });
      expect(toRead).toBeTruthy();
      const signed = rows.filter((row) => row.toRead !== true).map(({ id }) => id);
      expect(new Set((await fieldsOf(envelopeId)).map(({ documentId }) => documentId))).toEqual(new Set(signed));
    }
  });

  it("every pair already signed: nothing is added and nothing is sent", { timeout: 120_000 }, async () => {
    mocks.complete.mockReset();
    const envelopeId = await draft();
    await autoPlaceSignatureFields(ctx, { envelopeId });
    const before = (await fieldsOf(envelopeId)).length;
    const result = await suggestSignatureFields(ctx, { envelopeId });
    expect(result).toEqual({ count: 0, notice: "Every signer already has a signature field on every document. Nothing was added." });
    expect(mocks.complete).not.toHaveBeenCalled();
    expect((await fieldsOf(envelopeId)).length).toBe(before);
  });

  it("a field saved while the AI is answering is not overlapped or removed", { timeout: 120_000 }, async () => {
    mocks.complete.mockReset();
    const envelopeId = await draft();
    const document = await db.esigningEnvelopeDocument.findFirstOrThrow({ where: { envelopeId } });
    const signer = await db.esigningEnvelopeRecipient.findFirstOrThrow({ where: { envelopeId, name: ANA } });
    mocks.complete.mockImplementation(async () => {
      await db.esigningDocumentFieldDefinition.create({
        data: {
          workspaceId: staff.workspaceId,
          envelopeId,
          documentId: document.id,
          recipientId: signer.id,
          type: "TEXT",
          pageNumber: 1,
          xPercent: 0.121,
          yPercent: 0.7601,
          widthPercent: 0.3,
          heightPercent: 0.06,
          required: false,
          label: "Note",
          sortOrder: 0,
        },
      });
      return reply(goodFields);
    });
    await suggestSignatureFields(ctx, { envelopeId });
    const manual = await db.esigningDocumentFieldDefinition.findMany({ where: { envelopeId, label: "Note" } });
    expect(manual).toHaveLength(1);
    const note = manual[0]!;
    const others = (await fieldsOf(envelopeId)).filter((field) => field.id !== note.id);
    const overlapping = others.filter(
      (field) =>
        Number(field.xPercent) < Number(note.xPercent) + Number(note.widthPercent) &&
        Number(note.xPercent) < Number(field.xPercent) + Number(field.widthPercent) &&
        Number(field.yPercent) < Number(note.yPercent) + Number(note.heightPercent) &&
        Number(note.yPercent) < Number(field.yPercent) + Number(field.heightPercent),
    );
    expect(overlapping).toEqual([]);
  });

  it("a sent envelope is refused and the provider is not called", { timeout: 120_000 }, async () => {
    mocks.complete.mockReset();
    const envelopeId = await draft();
    await db.esigningEnvelope.update({ where: { id: envelopeId }, data: { status: "SENT" } });
    await expect(suggestSignatureFields(ctx, { envelopeId })).rejects.toThrow(/draft/i);
    expect(mocks.complete).not.toHaveBeenCalled();
  });

  it("an agent is refused and the provider is not called", { timeout: 120_000 }, async () => {
    mocks.complete.mockReset();
    const envelopeId = await draft();
    const agentCtx = { ...ctx, actor: "agent" as const };
    mocks.ctx = agentCtx;
    try {
      await expect(suggestSignatureFields(agentCtx, { envelopeId })).rejects.toThrow(/Agents cannot/);
    } finally {
      mocks.ctx = ctx;
    }
    expect(mocks.complete).not.toHaveBeenCalled();
  });

  it("with no signer yet: says what to add, sends nothing and writes no placement audit", { timeout: 120_000 }, async () => {
    mocks.complete.mockReset();
    const { envelopeId } = await createEnvelopeDraft(ctx, { title: "ZZ UX TEST Empty pack", companyId: staff.company.id });
    await addEnvelopeDocument(ctx, {
      envelopeId,
      source: { kind: "UPLOAD", file: { name: "ZZ UX TEST.pdf", bytes: await makePdfBytes(["ZZ UX TEST page"]) } },
    });
    const result = await suggestSignatureFields(ctx, { envelopeId });
    expect(result).toEqual({ count: 0, notice: "Add a document and a signer first. Nothing was added." });
    expect(mocks.complete).not.toHaveBeenCalled();
    expect(await db.auditLog.findMany({ where: { resourceId: envelopeId, action: "ESIGNING_FIELDS_AUTO_PLACED" } })).toHaveLength(0);
  });

  it("with documents only to read: says so in words, sends nothing", { timeout: 120_000 }, async () => {
    mocks.complete.mockReset();
    const envelopeId = await draft();
    await db.esigningEnvelopeDocument.updateMany({ where: { envelopeId }, data: { toRead: true } });
    expect(await suggestSignatureFields(ctx, { envelopeId })).toEqual({ count: 0, notice: "Add a document and a signer first. Nothing was added." });
    expect(mocks.complete).not.toHaveBeenCalled();
  });

  it("the standard placement alone never calls the provider", { timeout: 120_000 }, async () => {
    mocks.complete.mockReset();
    const envelopeId = await draft();
    await autoPlaceSignatureFields(ctx, { envelopeId });
    expect(mocks.complete).not.toHaveBeenCalled();
  });
});
