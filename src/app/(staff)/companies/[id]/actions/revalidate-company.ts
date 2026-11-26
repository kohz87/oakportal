import { revalidatePath } from "next/cache";

// Refreshes the client page and its audit history after a write.
export function revalidateCompany(companyId: string): void {
  revalidatePath("/companies/" + companyId);
  revalidatePath("/companies/" + companyId + "/audit");
}
