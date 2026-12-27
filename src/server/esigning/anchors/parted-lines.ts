import { isRecord } from "@/lib/db/is-record";

/** Under this name an envelope's metadata has the lines of signature blocks whose signer has to be said again, because two entries were taken apart after it was made (askPartedSigners): the signer's id by chosenLine. */
export const PARTED_LINES = "partedLines";

// Who had each of those lines then. It asks for as long as that signer has the line and nobody chose them for it since (findUnsureSigners).
export function partedLines(metadata: unknown): Record<string, unknown> {
  const parted = isRecord(metadata) ? metadata[PARTED_LINES] : null;
  return isRecord(parted) ? parted : {};
}
