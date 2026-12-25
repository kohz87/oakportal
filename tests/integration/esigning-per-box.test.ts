import "./load-test-env";
import { deflateSync, crc32 } from "node:zlib";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { draftFormBody } from "@/app/(public)/s/[token]/_lib/draft-form-body";
import { db } from "@/lib/db/client";
import { storeFile } from "@/lib/storage/store-file";
import { POST as savePost } from "@/app/(public)/s/[token]/save/route";
import { POST as signPost } from "@/app/(public)/s/[token]/sign/route";
import { FieldProblemsError } from "@/server/esigning/public/field-problems-error";
import { loadDraftAnswers } from "@/server/esigning/public/load-draft-answers";
import { publicSigningCtx } from "@/server/esigning/public/public-signing-ctx";
import { recordConsent } from "@/server/esigning/public/record-consent";
import { submitSignature } from "@/server/esigning/public/submit-signature";
import { appliedBoxes } from "./helpers/applied-boxes";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { postSigningForm } from "./helpers/post-signing-form";
import { sentSigningEnvelope } from "./helpers/sent-signing-envelope";
import { SIGNING_ORIGIN } from "./helpers/signing-constants";
import { sessionVersionOf } from "./helpers/session-version-of";

// A small RGBA PNG built in memory, as the signing page sends it. Its shade changes the bytes. (Same builder as esigning-finish.)
function pngDataUrl(width: number, height: number, shade = 180): string {
  const chunk = (type: string, data: Uint8Array): Uint8Array => {
    const out = new Uint8Array(12 + data.length);
    const view = new DataView(out.buffer);
    view.setUint32(0, data.length);
    out.set(Buffer.from(type, "ascii"), 4);
    out.set(data, 8);
    view.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length)));
    return out;
  };
  const header = new Uint8Array(13);
  const headerView = new DataView(header.buffer);
  headerView.setUint32(0, width);
  headerView.setUint32(4, height);
  header.set([8, 6, 0, 0, 0], 8);
  const row = new Uint8Array(1 + width * 4).fill(shade);
  row[0] = 0;
  const raw = new Uint8Array(row.length * height);
  for (let y = 0; y < height; y++) raw.set(row, y * row.length);
  const parts = [
    new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", header),
    chunk("IDAT", new Uint8Array(deflateSync(raw))),
    chunk("IEND", new Uint8Array(0)),
  ];
  return "data:image/png;base64," + Buffer.concat(parts.map((part) => Buffer.from(part))).toString("base64");
}

vi.mock("@/lib/http/run-after-response", () => ({
  runAfterResponse: async (task: () => Promise<void>) => {
    await task();
  },
}));

const workspaces: string[] = [];
let storageDir = "";
const IP = "203.0.113.7";
const PNG = pngDataUrl(40, 20);
const INITIALS_PNG = pngDataUrl(30, 16, 120);

beforeAll(async () => {
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-perbox-"));
  process.env.STORAGE_PATH = storageDir;
  process.env.MAIL_MODE = "outbox";
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  process.env.APP_PUBLIC_URL = SIGNING_ORIGIN;
});
afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
  await rm(storageDir, { recursive: true, force: true });
  delete process.env.APP_PUBLIC_URL;
});

// One signer with consent, and four boxes: three signature boxes (s1, s2, s3) and one initials box (i1). The first signature
// box is the one the sender's auto-placement made; the others are copies of it, lower on the same page.
async function setup(label: string) {
  const t = await sentSigningEnvelope(label, { requiresAccessCode: false });
  workspaces.push(t.staff.workspaceId);
  const ctx = publicSigningCtx(t.staff.workspaceId, "Mei Ling Tan", t.recipientId);
  await recordConsent(ctx, { recipientId: t.recipientId, sessionVersion: await sessionVersionOf(t.recipientId), envelopeId: t.envelopeId, accessVerified: true, ip: IP, userAgent: "vitest", now: new Date() });
  const auto = await db.esigningDocumentFieldDefinition.findFirstOrThrow({ where: { recipientId: t.recipientId, type: "SIGNATURE" } });
  const copy = (type: "SIGNATURE" | "INITIALS", step: number) =>
    db.esigningDocumentFieldDefinition.create({
      data: {
        workspaceId: auto.workspaceId,
        envelopeId: auto.envelopeId,
        documentId: auto.documentId,
        recipientId: auto.recipientId,
        type,
        pageNumber: auto.pageNumber,
        xPercent: auto.xPercent,
        yPercent: auto.yPercent + 0.05 * step,
        widthPercent: auto.widthPercent,
        heightPercent: auto.heightPercent,
        required: true,
        sortOrder: auto.sortOrder + step,
      },
    });
  const s2 = await copy("SIGNATURE", 1);
  const s3 = await copy("SIGNATURE", 2);
  const i1 = await copy("INITIALS", 3);
  return { t, ctx, s1: auto.id, s2: s2.id, s3: s3.id, i1: i1.id };
}

// The draft copy's revision goes up by one on every save, as the page sends it.
function saveBody(revision: number, fields: Record<string, string>) {
  return { revision: String(revision), ...fields };
}

describe("one field at a time: the sign service", () => {
  it("refuses a picture with no box applied, and names every box", async () => {
    const { t, ctx, s1, s2, s3, i1 } = await setup("per-box-none");
    const error = await submitSignature(ctx, {
      envelopeId: t.envelopeId, recipientId: t.recipientId, signatureDataUrl: PNG, initialsDataUrl: INITIALS_PNG, inputs: {},
      accessVerified: true, ip: IP, userAgent: "vitest", now: new Date(),
    }).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(FieldProblemsError);
    expect((error as FieldProblemsError).problems.map((p) => p.fieldId).sort()).toEqual([s1, s2, s3, i1].sort());
    expect(await db.esigningDocumentFieldValue.count({ where: { recipientId: t.recipientId, finalizedAt: { not: null } } })).toBe(0);
    expect((await db.esigningEnvelopeRecipient.findFirstOrThrow({ where: { id: t.recipientId } })).status).not.toBe("SIGNED");
    expect(await db.esigningEnvelopeEvent.count({ where: { envelopeId: t.envelopeId, action: "SIGNED" } })).toBe(0);
  });

  it("names only the boxes not applied yet, as signature problems", async () => {
    const { t, ctx, s1, s2, s3, i1 } = await setup("per-box-some");
    const error = await submitSignature(ctx, {
      envelopeId: t.envelopeId, recipientId: t.recipientId, signatureDataUrl: PNG, initialsDataUrl: INITIALS_PNG,
      inputs: { [s1]: "on", [i1]: "on" }, accessVerified: true, ip: IP, userAgent: "vitest", now: new Date(),
    }).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(FieldProblemsError);
    const problems = (error as FieldProblemsError).problems;
    expect(problems.map((p) => p.fieldId).sort()).toEqual([s2, s3].sort());
    expect(problems.every((p) => p.why === "signature")).toBe(true);
  });

  it("completes when every box is applied, and every signature row shares the one picture", async () => {
    const { t, ctx } = await setup("per-box-all");
    const result = await submitSignature(ctx, {
      envelopeId: t.envelopeId, recipientId: t.recipientId, signatureDataUrl: PNG, initialsDataUrl: INITIALS_PNG,
      inputs: await appliedBoxes(t.recipientId), accessVerified: true, ip: IP, userAgent: "vitest", now: new Date(),
    });
    expect(result.completed).toBe(true);
    const rows = await db.esigningDocumentFieldValue.findMany({
      where: { recipientId: t.recipientId, fieldDefinition: { type: { in: ["SIGNATURE", "INITIALS"] } } },
      include: { fieldDefinition: { select: { type: true } } },
    });
    expect(rows).toHaveLength(4);
    const signatureRows = rows.filter((row) => row.fieldDefinition.type === "SIGNATURE");
    expect(signatureRows).toHaveLength(3);
    expect(new Set(signatureRows.map((row) => row.signatureFileId)).size).toBe(1);
    expect(signatureRows.every((row) => row.signatureFileId !== null && row.value === null)).toBe(true);
    expect((await db.esigningEnvelope.findFirstOrThrow({ where: { id: t.envelopeId } })).status).toBe("COMPLETED");
    expect(await db.esigningIssuedArtifact.count({ where: { envelopeId: t.envelopeId, kind: "SIGNED_DOCUMENT" } })).toBeGreaterThan(0);
  });
});

describe("one field at a time: the sign route", () => {
  it("refuses an old form that posts only the pictures, and records nothing", async () => {
    const { t } = await setup("per-box-route");
    const res = await postSigningForm(signPost, t.token, "/sign", { signature: PNG, initials: INITIALS_PNG });
    expect(res.status).toBe(303);
    const first = new URL(res.headers.get("location") ?? "", SIGNING_ORIGIN).searchParams.getAll("f")[0] ?? "";
    expect(first.endsWith(".signature")).toBe(true);
    expect((await db.esigningEnvelopeRecipient.findFirstOrThrow({ where: { id: t.recipientId } })).status).not.toBe("SIGNED");
  });
});

describe("one field at a time: saved progress", () => {
  it("keeps one box applied and the picture when one box is saved", async () => {
    const { t, ctx, s1, s2, s3 } = await setup("per-box-draft");
    const first = await postSigningForm(savePost, t.token, "/save", saveBody(1, { signature: PNG, ["field-" + s1]: "on" }));
    expect(first.status).toBe(200);
    const draft = await loadDraftAnswers(ctx, { recipientId: t.recipientId, accessVerified: true, now: new Date() });
    expect(draft.fields[s1]).toBe("on");
    expect(draft.fields[s2]).toBe("");
    expect(draft.fields[s3]).toBe("");
    expect(draft.signature.startsWith("data:image/png;base64,")).toBe(true);
    const rows = await db.esigningDocumentFieldValue.findMany({ where: { recipientId: t.recipientId }, select: { fieldDefinitionId: true, value: true } });
    expect(rows.find((row) => row.fieldDefinitionId === s1)?.value).toBe("on");
    expect(rows.find((row) => row.fieldDefinitionId === s2)?.value).toBe("");
    expect(rows.find((row) => row.fieldDefinitionId === s3)?.value).toBe("");
  });

  it("clears one box without losing the picture", async () => {
    const { t, ctx, s1, s2 } = await setup("per-box-clear");
    await postSigningForm(savePost, t.token, "/save", saveBody(1, { signature: PNG, ["field-" + s1]: "on" }));
    await postSigningForm(savePost, t.token, "/save", saveBody(2, { ["field-" + s2]: "on" }));
    const both = await loadDraftAnswers(ctx, { recipientId: t.recipientId, accessVerified: true, now: new Date() });
    expect([both.fields[s1], both.fields[s2]]).toEqual(["on", "on"]);
    await postSigningForm(savePost, t.token, "/save", saveBody(3, { ["field-" + s1]: "" }));
    const one = await loadDraftAnswers(ctx, { recipientId: t.recipientId, accessVerified: true, now: new Date() });
    expect([one.fields[s1], one.fields[s2]]).toEqual(["", "on"]);
    expect(one.signature).not.toBe("");
    await postSigningForm(savePost, t.token, "/save", saveBody(4, { ["field-" + s2]: "" }));
    const none = await loadDraftAnswers(ctx, { recipientId: t.recipientId, accessVerified: true, now: new Date() });
    expect(none.signature).not.toBe("");
  });

  it("restores an older draft, with every box applied, and finishes from it", async () => {
    const { t, ctx, s1, s2, s3, i1 } = await setup("per-box-old");
    const sigFile = await storeFile(t.staff.ctx, { name: "esign-draft-signature.png", mimeType: "image/png", bytes: Buffer.from(PNG.split(",")[1]!, "base64") });
    const initFile = await storeFile(t.staff.ctx, { name: "esign-draft-initials.png", mimeType: "image/png", bytes: Buffer.from(INITIALS_PNG.split(",")[1]!, "base64") });
    for (const fieldDefinitionId of [s1, s2, s3]) {
      await db.esigningDocumentFieldValue.create({ data: { workspaceId: t.staff.workspaceId, fieldDefinitionId, recipientId: t.recipientId, value: null, signatureFileId: sigFile.id, revision: 1 } });
    }
    await db.esigningDocumentFieldValue.create({ data: { workspaceId: t.staff.workspaceId, fieldDefinitionId: i1, recipientId: t.recipientId, value: null, signatureFileId: initFile.id, revision: 1 } });
    const draft = await loadDraftAnswers(ctx, { recipientId: t.recipientId, accessVerified: true, now: new Date() });
    expect([draft.fields[s1], draft.fields[s2], draft.fields[s3], draft.fields[i1]]).toEqual(["on", "on", "on", "on"]);
    const result = await submitSignature(ctx, {
      envelopeId: t.envelopeId, recipientId: t.recipientId, signatureDataUrl: PNG, initialsDataUrl: INITIALS_PNG,
      inputs: await appliedBoxes(t.recipientId), accessVerified: true, ip: IP, userAgent: "vitest", now: new Date(),
    });
    expect(result.completed).toBe(true);
  });

  it("keeps the other boxes applied when an older draft changes only one box", async () => {
    const { t, ctx, s1, s2, s3 } = await setup("per-box-old-change");
    const sigFile = await storeFile(t.staff.ctx, { name: "esign-draft-signature.png", mimeType: "image/png", bytes: Buffer.from(PNG.split(",")[1]!, "base64") });
    for (const fieldDefinitionId of [s1, s2, s3]) {
      await db.esigningDocumentFieldValue.create({ data: { workspaceId: t.staff.workspaceId, fieldDefinitionId, recipientId: t.recipientId, value: null, signatureFileId: sigFile.id, revision: 1 } });
    }
    await postSigningForm(savePost, t.token, "/save", saveBody(2, { ["field-" + s1]: "" }));
    const draft = await loadDraftAnswers(ctx, { recipientId: t.recipientId, accessVerified: true, now: new Date() });
    expect([draft.fields[s1], draft.fields[s2], draft.fields[s3]]).toEqual(["", "on", "on"]);
  });

  it("does not mark an old draft's boxes applied when a first picture is saved", async () => {
    const { t, ctx, s1, s2, s3, i1 } = await setup("per-box-text-only");
    // Old rows with no file and no value: a draft saved with text only.
    for (const fieldDefinitionId of [s1, s2, s3, i1]) {
      await db.esigningDocumentFieldValue.create({ data: { workspaceId: t.staff.workspaceId, fieldDefinitionId, recipientId: t.recipientId, value: null, revision: 1 } });
    }
    await postSigningForm(savePost, t.token, "/save", saveBody(2, { signature: PNG, ["field-" + s1]: "on" }));
    const draft = await loadDraftAnswers(ctx, { recipientId: t.recipientId, accessVerified: true, now: new Date() });
    expect([draft.fields[s1], draft.fields[s2], draft.fields[s3]]).toEqual(["on", "", ""]);
  });

  it("removes a signature from every box and from saved progress, and keeps the initials", async () => {
    const { t, ctx, s1, s2, s3, i1 } = await setup("per-box-remove");
    const boxes = { [s1]: "on", [s2]: "on", [s3]: "on", [i1]: "on" };
    const before = { fields: boxes, signature: PNG, initials: INITIALS_PNG };
    const post = (body: URLSearchParams) => postSigningForm(savePost, t.token, "/save", Object.fromEntries(body));
    await post(draftFormBody(before, { fields: {}, signature: "", initials: "" }, 1));
    const signatureFiles = () => db.storedFile.count({ where: { workspaceId: t.staff.workspaceId, name: "esign-draft-signature.png" } });
    expect(await signatureFiles()).toBe(1);

    const removed = { fields: { ...boxes, [s1]: "", [s2]: "", [s3]: "" }, signature: "", initials: INITIALS_PNG };
    expect((await post(draftFormBody(removed, before, 2))).status).toBe(200);
    const draft = await loadDraftAnswers(ctx, { recipientId: t.recipientId, accessVerified: true, now: new Date() });
    expect(draft.signature).toBe("");
    expect([draft.fields[s1], draft.fields[s2], draft.fields[s3], draft.fields[i1]]).toEqual(["", "", "", "on"]);
    expect(draft.initials).not.toBe("");
    const rows = await db.esigningDocumentFieldValue.findMany({ where: { fieldDefinitionId: { in: [s1, s2, s3] } }, select: { signatureFileId: true, value: true } });
    expect(rows.every((row) => row.signatureFileId === null && row.value === "")).toBe(true);
    expect(await signatureFiles()).toBe(0);
  });
});
