import type { Ctx } from "@/lib/ctx/types";
import { PermissionError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { restoreCompany } from "@/server/companies/restore-company";
import { restoreVaultDocument } from "@/server/vault/restore-vault-document";
import { restoredText } from "@/lib/templates/gone/restored-text";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import type { DeletedKind } from "./deleted-kinds";
import { deletedItemSchema } from "./schemas";
import { restoreContact } from "./restore-contact";
import { restoreForm } from "./restore-form";
import { restoreGeneratedDocument } from "./restore-generated-document";
import { restorePartial } from "./restore-partial";
import { restoreTemplate } from "./restore-template";

// Puts one record back out of the bin. Companies and vault documents use their own restore services; the rest use
// the small restores in this folder. Only a signed-in person may restore, and the bin's own permission is needed too. message: what came back with it and
// what could not; empty when there is nothing to say.
export async function restoreDeletedItem(ctx: Ctx, input: unknown): Promise<{ kind: DeletedKind; id: string; message: string }> {
  let message = "";
  const item = parseOrThrow(deletedItemSchema, input);
  if (ctx.actor !== "person" || ctx.userId === null) throw new PermissionError("Only a signed-in person can restore items.");
  await requirePermission(ctx, "bin", "update");
  switch (item.kind) {
    case "company":
      await restoreCompany(ctx, { companyId: item.id });
      break;
    case "vault":
      await restoreVaultDocument(ctx, { documentId: item.id });
      break;
    case "contact":
      await restoreContact(ctx, { id: item.id });
      break;
    case "template":
      message = restoredText(await restoreTemplate(ctx, { id: item.id }));
      break;
    case "partial":
      message = restoredText(await restorePartial(ctx, { id: item.id }));
      break;
    case "form":
      await restoreForm(ctx, { id: item.id });
      break;
    case "generated":
      await restoreGeneratedDocument(ctx, { id: item.id });
      break;
  }
  return { kind: item.kind, id: item.id, message };
}
