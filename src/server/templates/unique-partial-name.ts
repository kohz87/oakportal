import { ConflictError } from "@/lib/errors";

// Maps a unique-index violation on the reference name to a form-friendly conflict; rethrows anything else.
export function uniquePartialNameError(err: unknown): never {
  if ((err as { code?: string }).code === "P2002") {
    throw new ConflictError("A section with this reference name already exists, here or in the recycle bin. Use another name, or restore that one.");
  }
  throw err;
}
