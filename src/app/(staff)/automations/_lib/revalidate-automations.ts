import { revalidatePath } from "next/cache";

// After an automation change: the automation pages, the form and response pages that show automations, and the root layout
// (the nav badge for runs that need attention lives there).
export function revalidateAutomations(): void {
  revalidatePath("/automations", "layout");
  revalidatePath("/documents/forms", "layout");
  revalidatePath("/", "layout");
}
