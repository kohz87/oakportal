import { ConflictError, NotFoundError } from "@/lib/errors";
import { isMissingFileError } from "./is-missing-file-error";
import { StoredFileDamagedError } from "./stored-file-damaged-error";

// For the catch of a read of a kept Word file: null when the file is gone or is not the one that was kept, so that what depends on it can say so. Anything else, such as a disk out of reach, stops:
// the file may well be there, and nothing may be made or offered in its place.
export function noneIfMissing(err: unknown): null {
  if (isMissingFileError(err) || err instanceof NotFoundError || err instanceof StoredFileDamagedError) return null;
  throw new ConflictError("The Word file couldn't be read just now. Try again in a moment.");
}
