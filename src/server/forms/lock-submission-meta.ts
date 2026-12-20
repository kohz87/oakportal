import { Prisma } from "@/generated/prisma/client";
import { asJsonRecord } from "@/lib/forms/read-json/as-json-record";
import { toInputJson } from "./to-input-json";

type Tx = Pick<Prisma.TransactionClient, "$queryRaw" | "formSubmission">;

// Reads a response's metadata under a row lock (SELECT ... FOR UPDATE), lets the caller change it, and writes it back, so two
// saves (a tag and a review stamp, say) cannot overwrite each other. The change gets a copy of the stored metadata and returns
// only the keys to set; a key returned as undefined is removed, and every other stored key stays. Call inside a transaction.
// Returns the new metadata, or null when the response is not in this workspace.
export async function lockSubmissionMeta(
  tx: Tx,
  workspaceId: string,
  submissionId: string,
  change: (current: Record<string, unknown>) => Record<string, unknown>,
): Promise<Record<string, unknown> | null> {
  const rows = await tx.$queryRaw<{ metadata: unknown }[]>(
    Prisma.sql`SELECT "metadata" FROM "FormSubmission" WHERE "id" = ${submissionId} AND "workspaceId" = ${workspaceId} FOR UPDATE`,
  );
  if (rows.length === 0) return null;
  const current = structuredClone(asJsonRecord(rows[0]!.metadata));
  const next = { ...current };
  for (const [key, value] of Object.entries(change(structuredClone(current)))) {
    if (value === undefined) delete next[key];
    else next[key] = value;
  }
  await tx.formSubmission.updateMany({ where: { id: submissionId, workspaceId }, data: { metadata: toInputJson(next) } });
  return next;
}
