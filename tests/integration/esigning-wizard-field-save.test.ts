import "./load-test-env";
import { afterAll, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import { addEnvelopeDocument } from "@/server/esigning/add-envelope-document";
import { createEnvelopeDraft } from "@/server/esigning/create-envelope-draft";
import { setEnvelopeRecipients } from "@/server/esigning/set-envelope-recipients";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makePdfBytes } from "./helpers/make-pdf-bytes";
import { makeVaultUser } from "./helpers/make-vault-user";
import { SIGNING_GRANTS } from "./helpers/signing-constants";

const mocks = vi.hoisted(() => ({ requireCtx: vi.fn() }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: mocks.requireCtx }));

import { saveFieldsAction } from "@/app/(staff)/documents/esigning/new/actions/save-fields-action";
import { loadEnvelopeView } from "@/app/(staff)/documents/esigning/new/_data/load-envelope-view";
import { toWizardFields } from "@/app/(staff)/documents/esigning/new/_lib/to-wizard-fields";
import { fieldInputs } from "@/app/(staff)/documents/esigning/new/_lib/field-inputs";

let workspaceId: string | null = null;
afterAll(async () => {
  if (workspaceId) await deleteTestWorkspace(db, workspaceId);
});

describe("saving the wizard's fields", () => {
  it("keeps each field's name and required choice through a save and a resume", async () => {
    const staff = await makeVaultUser("Wizard field names", SIGNING_GRANTS);
    workspaceId = staff.workspaceId;
    mocks.requireCtx.mockResolvedValue(staff.ctx);
    const { envelopeId } = await createEnvelopeDraft(staff.ctx, { title: "Share transfer", companyId: staff.company.id });
    const added = await addEnvelopeDocument(staff.ctx, {
      envelopeId,
      source: { kind: "UPLOAD", file: { name: "Share transfer.pdf", bytes: await makePdfBytes(["Page one"]) } },
      visibility: "EVERYONE",
    });
    const { recipients } = await setEnvelopeRecipients(staff.ctx, {
      envelopeId,
      signingOrder: "SEQUENTIAL",
      recipients: [{ name: "Mei Ling Tan", email: "mei.ling@kopi.example", type: "SIGNER", requiresAccessCode: false, documentIds: [added.envelopeDocumentId] }],
    });
    const base = { documentId: added.envelopeDocumentId, page: 1, signerId: recipients[0]!.id, x: 0.1, width: 0.2, height: 0.05 };
    const saved = await saveFieldsAction({
      envelopeId,
      seen: { [added.envelopeDocumentId]: added.originalHash },
      fields: [
        { ...base, key: "a", kind: "TEXT", y: 0.1, required: true, label: "Job title" },
        { ...base, key: "b", kind: "CHECKBOX", y: 0.3, required: false, label: "" },
      ],
    });
    expect(saved.ok).toBe(true);
    const resumed = fieldInputs(toWizardFields((await loadEnvelopeView(staff.ctx, envelopeId)).fields));
    expect(resumed.map((f) => [f.kind, f.required, f.label]).sort()).toEqual([
      ["CHECKBOX", false, ""],
      ["TEXT", true, "Job title"],
    ]);
  });
});
