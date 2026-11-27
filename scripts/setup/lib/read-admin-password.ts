import { readPassword } from "../../backup/read-password";

// Asks for the password. On a terminal it is asked twice, with no echo. Piped on stdin it is read once.
export async function readAdminPassword(): Promise<string> {
  const first = await readPassword("New password for the first Admin: ");
  if (!process.stdin.isTTY) return first;
  const second = await readPassword("Type the same password again: ");
  if (first !== second) throw new Error("The two passwords do not match. Nothing was changed.");
  return first;
}
