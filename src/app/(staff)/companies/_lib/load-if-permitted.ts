import { PermissionError } from "@/lib/errors";

// Runs a service that may refuse this person. A refusal gives null, so the caller can leave that section out;
// any other error still throws.
export async function loadIfPermitted<T>(load: () => Promise<T>): Promise<T | null> {
  try {
    return await load();
  } catch (err) {
    if (err instanceof PermissionError) return null;
    throw err;
  }
}
