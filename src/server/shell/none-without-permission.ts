import { PermissionError } from "@/lib/errors";

// Runs a list loader; when the person may not read that kind, answers an empty list so the other kinds still show.
export async function noneWithoutPermission<T>(load: () => Promise<T[]>): Promise<T[]> {
  try {
    return await load();
  } catch (error) {
    if (error instanceof PermissionError) return [];
    throw error;
  }
}
