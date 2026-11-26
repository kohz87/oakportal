import { revalidatePath } from "next/cache";

// Refreshes the users and roles screens after a change to people or to role membership counts.
export function revalidateUsers(): void {
  revalidatePath("/setup/users");
  revalidatePath("/setup/roles");
}
