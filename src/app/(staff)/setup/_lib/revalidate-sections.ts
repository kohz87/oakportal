import { revalidatePath } from "next/cache";

// Refreshes every screen that shows a section's wording or says that it is still a Word file.
export function revalidateSections(): void {
  revalidatePath("/setup/partials");
  revalidatePath("/setup/partials/[id]", "page");
  revalidatePath("/setup/partials/[id]/history", "page");
  revalidatePath("/setup/catalog");
}
