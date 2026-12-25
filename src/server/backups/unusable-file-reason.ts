import { isMissingFileError } from "@/lib/storage/is-missing-file-error";
import { StoredFileDamagedError } from "@/lib/storage/stored-file-damaged-error";

// Why a file can be left out of a backup: it is not on disk, or its bytes have changed. Any other error (the disk, the rights) is
// thrown again, because then the file may well be there and whole.
export function unusableFileReason(err: unknown): "missing" | "damaged" {
  if (isMissingFileError(err)) return "missing";
  if (err instanceof StoredFileDamagedError) return "damaged";
  throw err;
}
