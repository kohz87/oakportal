import { revalidatePath } from "next/cache";

// Refreshes the inbox and the company pages, which an applied change can touch.
export function revalidateIntake(): void {
  revalidatePath("/documents/intake");
  revalidatePath("/companies", "layout");
}
