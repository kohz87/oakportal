import { revalidatePath } from "next/cache";

// Refreshes the list and the envelope page after a change.
export function revalidateEnvelope(envelopeId: string): void {
  revalidatePath("/documents/esigning");
  revalidatePath("/documents/esigning/" + envelopeId);
}
