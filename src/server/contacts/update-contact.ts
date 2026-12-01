import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { rethrowUniqueConflict } from "./rethrow-unique-conflict";
import { updateContactSchema } from "./schemas";
import { updateContactInTx } from "./update-contact-in-tx";

// Updates the given fields of a live contact. A new ID number is re-encrypted and re-hashed.
export async function updateContact(ctx: Ctx, input: unknown) {
  await requirePermission(ctx, "contacts", "update");
  const { contactId, ...patch } = parseOrThrow(updateContactSchema, input);
  return getScopedDb(ctx)
    .$transaction((tx) => updateContactInTx(tx, ctx, contactId, patch))
    .catch((err) => rethrowUniqueConflict(err, "Another contact already has this ID type and number."));
}
