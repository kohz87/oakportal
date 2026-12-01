import { getScopedDb } from "@/lib/db/scoped";
import { ValidationError } from "@/lib/errors";

type ScopedTx = Parameters<Parameters<ReturnType<typeof getScopedDb>["$transaction"]>[0]>[0];

// A form's name must be its own, so two forms are never mixed up in the list. Compared exactly, ignoring only case and edge
// spaces ("A_B" and "AxB" are different names). Archived forms count; a form being renamed does not clash with itself.
// Run inside the transaction that writes the name: a per-workspace lock makes two people saving the same name at once take turns,
// so the second one sees the first.
export async function assertFormTitleFree(tx: ScopedTx, workspaceId: string, title: string, exceptFormId?: string): Promise<void> {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${"form-title:" + workspaceId}))`;
  const others = await tx.form.findMany({ where: { workspaceId, deletedAt: null, ...(exceptFormId ? { NOT: { id: exceptFormId } } : {}) }, select: { title: true } });
  const wanted = title.trim().toLowerCase();
  if (!others.some((other) => other.title.trim().toLowerCase() === wanted)) return;
  const message = "A form with this name already exists. Choose a different name.";
  throw new ValidationError(message, { title: [message] });
}
