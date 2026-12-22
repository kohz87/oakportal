import type { ScopedTx } from "@/lib/db/scoped-types";
import { ConflictError } from "@/lib/errors";
import { chooseEnabledConnector } from "@/server/connectors/choose-enabled-connector";

// What "Turn on AI review" checked before its transaction, checked again inside it and held until it ends: the form is not in the
// recycle bin, and an AI connector is in use. The rows are locked for share, so neither can be changed away under the turn-on.
export async function holdAiReviewNeeds(tx: ScopedTx, workspaceId: string, formId: string): Promise<void> {
  const forms = await tx.$queryRaw<{ deletedAt: Date | null }[]>`
    SELECT "deletedAt" FROM "Form" WHERE "id" = ${formId} AND "workspaceId" = ${workspaceId} FOR SHARE`;
  if (forms.length === 0 || forms[0]!.deletedAt !== null) throw new ConflictError("This form was moved to the recycle bin. Nothing was turned on.");
  await tx.$queryRaw`SELECT "id" FROM "Connector" WHERE "workspaceId" = ${workspaceId} AND "type" = 'AI' FOR SHARE`;
  const rows = await tx.connector.findMany({ where: { type: "AI", status: "ENABLED" }, orderBy: { createdAt: "asc" } });
  if (!chooseEnabledConnector(rows)) throw new ConflictError("The AI connector was switched off. Nothing was turned on.");
}
