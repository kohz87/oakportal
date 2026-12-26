import { revalidatePath } from "next/cache";

// Refreshes every screen that shows a section's wording or says that it is still a Word file.
export function revalidateSections(): void {
  revalidatePath("/setup/sections");
  revalidatePath("/setup/sections/[id]", "page");
  revalidatePath("/setup/sections/[id]/history", "page");
  revalidatePath("/setup/catalog");
}
