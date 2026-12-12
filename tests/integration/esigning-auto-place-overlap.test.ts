import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { addEnvelopeDocument } from "@/server/esigning/add-envelope-document";
import { autoPlaceSignatureFields } from "@/server/esigning/auto-place-signature-fields";
import { createEnvelopeDraft } from "@/server/esigning/create-envelope-draft";
import { setEnvelopeRecipients } from "@/server/esigning/set-envelope-recipients";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makePdfBytes } from "./helpers/make-pdf-bytes";
import { makeVaultUser } from "./helpers/make-vault-user";
import { SIGNING_GRANTS } from "./helpers/signing-constants";

const mocks = vi.hoisted(() => ({ ctx: null as unknown }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => mocks.ctx }));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));

let staff: Awaited<ReturnType<typeof makeVaultUser>>;
let ctx: Ctx;

beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  staff = await makeVaultUser("auto-overlap", SIGNING_GRANTS);
  ctx = staff.ctx;
  mocks.ctx = staff.ctx;
});

afterAll(async () => {
  if (staff) await deleteTestWorkspace(db, staff.workspaceId);
});

describe("auto-place never covers a box that is already there", () => {
  // Saves these signers (by first name; a kept one keeps their id), then auto-places.
  const placeFor = async (envelopeId: string, names: string[]) => {
    const live = await db.esigningEnvelopeRecipient.findMany({ where: { envelopeId, type: "SIGNER", removedAt: null } });
    await setEnvelopeRecipients(ctx, {
      envelopeId,
      signingOrder: "PARALLEL",
      recipients: names.map((name) => ({
        id: live.find((row) => row.name === name)?.id,
        name,
        email: name.toLowerCase() + "@kopi.example",
        type: "SIGNER" as const,
        documentIds: [],
      })),
    });
    await autoPlaceSignatureFields(ctx, { envelopeId });
  };
  const draft = async () => {
    const { envelopeId } = await createEnvelopeDraft(ctx, { title: "Board pack", companyId: staff.company.id });
    await addEnvelopeDocument(ctx, { envelopeId, source: { kind: "UPLOAD", file: { name: "Resolution.pdf", bytes: await makePdfBytes(["Made-up"]) } } });
    return envelopeId;
  };
  const overlaps = async (envelopeId: string) => {
    const boxes = (await db.esigningDocumentFieldDefinition.findMany({ where: { envelopeId } })).map((field) => ({
      at: field.documentId + "|" + field.pageNumber,
      x: Number(field.xPercent),
      y: Number(field.yPercent),
      w: Number(field.widthPercent),
      h: Number(field.heightPercent),
    }));
    const covered = boxes.flatMap((a, i) =>
      boxes.slice(i + 1).filter((b) => a.at === b.at && a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h),
    );
    return { fields: boxes.length, covered: covered.length, offPage: boxes.filter((box) => box.y < 0 || box.y + box.h > 1).length };
  };

  it("after one of two signers is swapped for another", async () => {
    const envelopeId = await draft();
    await placeFor(envelopeId, ["Ann", "Ben"]);
    await placeFor(envelopeId, ["Ben", "Cara"]);
    expect(await overlaps(envelopeId)).toEqual({ fields: 4, covered: 0, offPage: 0 });
  });

  it("when a fifth signer is added after four were placed", async () => {
    const envelopeId = await draft();
    await placeFor(envelopeId, ["Ann", "Ben", "Cara", "Dan"]);
    await placeFor(envelopeId, ["Ann", "Ben", "Cara", "Dan", "Eve"]);
    expect(await overlaps(envelopeId)).toEqual({ fields: 10, covered: 0, offPage: 0 });
  });
});
