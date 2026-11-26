import { revalidatePath } from "next/cache";

// Refreshes the rules list and, when given, one rule's page.
export function revalidateRules(ruleId?: string): void {
  revalidatePath("/setup/rules");
  if (ruleId) revalidatePath("/setup/rules/" + ruleId);
}
