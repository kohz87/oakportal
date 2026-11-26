import { revalidatePath } from "next/cache";

// Refreshes the roles screen and the users screen, which shows the same roles.
export function revalidateRoles(): void {
  revalidatePath("/setup/roles");
  revalidatePath("/setup/users");
}
