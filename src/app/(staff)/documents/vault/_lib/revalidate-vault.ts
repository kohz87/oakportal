import { revalidatePath } from "next/cache";

// Refreshes the vault list and one document after a change.
export function revalidateVault(documentId: string | null): void {
  revalidatePath("/documents/vault");
  if (documentId) revalidatePath("/documents/vault/" + documentId);
}
