import "./load-test-env";
import { existsSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { chromePath } from "@/lib/pdf/chrome-path";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { generateBatchItem } from "@/server/generation/generate-batch-item";
import { planSigners } from "@/server/generation/signing/plan-signers";
import { readDocumentAnchors } from "@/server/generation/read-document-anchors";
import { startGenerationBatch } from "@/server/generation/start-generation-batch";
import { createTemplate } from "@/server/templates/create-template";
import { DIRECTORS_RESOLUTION_DOC } from "../../prisma/seed-data/docs/directors-resolution-doc";
import { TYPED_LINES_RESOLUTION_DOC } from "../helpers/typed-lines-resolution-doc";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeVaultUser } from "./helpers/make-vault-user";

const GRANTS = ["generation:CREATE", "generation:READ", "generation:UPDATE", "templates:READ", "templates:CREATE", "companies:READ", "vault:CREATE", "vault:READ", "esigning:CREATE", "esigning:READ", "esigning:UPDATE"].map((one) => one.split(":")) as [string, PermissionAction][];
let staff: Awaited<ReturnType<typeof makeVaultUser>>;

// The real Chrome: where somebody signs is read from the printed page.
describe.skipIf(!existsSync(chromePath()))("who signs the resolution of a new install", () => {
  beforeAll(async () => {
    process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
    staff = await makeVaultUser("resolution-blocks", GRANTS);
    for (const [name, role] of [["ZZ Ann Tan", "DIRECTOR"], ["ZZ Ben Lim", "DIRECTOR"], ["ZZ Cara Ong", "SECRETARY"]] as const) {
      await db.companyOfficer.create({ data: { workspaceId: staff.workspaceId, companyId: staff.company.id, role, name } });
    }
  });
  afterAll(async () => {
    if (staff) await deleteTestWorkspace(db, staff.workspaceId);
  });

  async function made(name: string, contentJson: TiptapNode) {
    const templateId = (await createTemplate(staff.ctx, { name, category: "RESOLUTION", pageSize: "A4", contentJson })).value.id;
    const started = await startGenerationBatch(staff.ctx, { templateIds: [templateId], companyIds: [staff.company.id], masterValues: {} } as Parameters<typeof startGenerationBatch>[1]);
    const item = started.items[0]!;
    await generateBatchItem(staff.ctx, { batchId: started.batchId, itemId: item.itemId });
    return db.generatedDocument.findUniqueOrThrow({ where: { id: item.documentId! } });
  }

  it("is each director in a block of their own; the old one with typed lines goes along to read, and says how many lines stay empty", async () => {
    const [now, old] = [await made("ZZ UX TEST Resolution", DIRECTORS_RESOLUTION_DOC), await made("ZZ UX TEST Old resolution", TYPED_LINES_RESOLUTION_DOC)];
    const documents = [now, old].map((doc) => ({ id: doc.id, name: doc.title, marks: readDocumentAnchors(doc), html: doc.content }));
    const plan = await planSigners(staff.ctx, { companyId: staff.company.id, documents });
    expect(plan.problems).toEqual([]);
    expect(plan.signers.map((signer) => [signer.name, signer.documentIds])).toEqual([["ZZ Ann Tan", [now.id]], ["ZZ Ben Lim", [now.id]]]);
    expect(plan.documents.map(({ id, toRead, typedLines }) => [id, toRead, typedLines])).toEqual([[now.id, false, 0], [old.id, true, 3]]);
  }, 60_000);
});
