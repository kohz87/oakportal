import { revalidatePath } from "next/cache";

// Refreshes both work screens after any write, because a deadline change can touch a service and the reverse.
export function revalidateWork(): void {
  revalidatePath("/deadlines");
  revalidatePath("/services");
}
