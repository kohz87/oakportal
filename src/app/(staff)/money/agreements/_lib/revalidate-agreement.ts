import { revalidatePath } from "next/cache";

// Refreshes the agreement screen and the company it belongs to after a write.
export function revalidateAgreement(agreementId: string, companyId?: string): void {
  revalidatePath("/money/agreements/" + agreementId);
  if (companyId) revalidatePath("/companies/" + companyId);
}
