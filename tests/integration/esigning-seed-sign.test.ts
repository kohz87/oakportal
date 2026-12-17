import "./load-test-env";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import { signAsRecipient } from "../../prisma/seed-data/esigning/sign-as-recipient";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { sentSigningEnvelope } from "./helpers/sent-signing-envelope";
import { SIGNING_ORIGIN } from "./helpers/signing-constants";

vi.mock("@/lib/http/run-after-response", () => ({
  runAfterResponse: async (task: () => Promise<void>) => {
    await task();
  },
}));

const workspaces: string[] = [];
let storageDir = "";

beforeAll(async () => {
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-seedsign-"));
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

describe("the demo seed's signing step", () => {
  it("signs an envelope with more than one signature box", async () => {
    const t = await sentSigningEnvelope("seed-sign", { requiresAccessCode: false });
    workspaces.push(t.staff.workspaceId);
    const first = await db.esigningDocumentFieldDefinition.findFirstOrThrow({ where: { recipientId: t.recipientId, type: "SIGNATURE" } });
    await db.esigningDocumentFieldDefinition.create({
      data: {
        workspaceId: first.workspaceId,
        envelopeId: first.envelopeId,
        documentId: first.documentId,
        recipientId: first.recipientId,
        type: "SIGNATURE",
        pageNumber: first.pageNumber,
        xPercent: first.xPercent,
        yPercent: first.yPercent + 0.1,
        widthPercent: first.widthPercent,
        heightPercent: first.heightPercent,
        required: true,
        sortOrder: first.sortOrder + 1,
      },
    });
    expect(await signAsRecipient(t.staff.ctx, t.envelopeId, t.recipientId, "Mei Ling Tan")).toBe(true);
    expect((await db.esigningEnvelopeRecipient.findFirstOrThrow({ where: { id: t.recipientId } })).status).toBe("SIGNED");
  }, 60_000);
});
