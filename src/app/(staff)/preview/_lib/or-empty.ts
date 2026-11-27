import { PermissionError } from "@/lib/errors";

// An empty list when the person lacks the permission to read that kind of item; any other error still throws.
export async function orEmpty<T>(work: Promise<T[]>): Promise<T[]> {
  try {
    return await work;
  } catch (err) {
    if (err instanceof PermissionError) return [];
    throw err;
  }
}
