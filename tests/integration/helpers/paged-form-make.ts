import { randomBytes } from "node:crypto";
import { db } from "@/lib/db/client";
import { createTestWorkspace } from "./create-test-workspace";
import { workspaces, type Row } from "./paged-form-shared";

// Creates a made-up published form with the given rows in a new test workspace.
export async function makeForm(label: string, rows: Row[], settings: Record<string, unknown> = {}) {
  const { workspaceId } = await createTestWorkspace(db, label);
  workspaces.push(workspaceId);
  const form = await db.form.create({
    data: { workspaceId, title: "Kopi Lane Holdings onboarding", slug: "pf-" + randomBytes(4).toString("hex"), publicId: "pf-" + randomBytes(6).toString("hex"), status: "PUBLISHED", settings: settings as never },
  });
  let position = 0;
  for (const row of rows) {
    position += 1;
    await db.formField.create({
      data: {
        workspaceId, formId: form.id, key: row.key, type: row.type ?? "SHORT_TEXT", label: row.label ?? row.key, inputType: row.inputType, isRequired: row.required ?? false, isReadOnly: row.readOnly ?? false, position,
        condition: (row.condition ?? undefined) as never, validation: (row.validation ?? undefined) as never,
        options: { choices: (row.options ?? []).map((value) => ({ value, label: value })), mapTo: null, presetId: null },
      },
    });
  }
  return { workspaceId, formId: form.id, publicId: form.publicId };
}
