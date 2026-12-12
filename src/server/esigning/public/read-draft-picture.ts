import { createHash } from "node:crypto";
import { ValidationError } from "@/lib/errors";
import { decodeSignaturePng } from "./decode-signature-png";
import { normaliseSignaturePng } from "./normalise-signature-png";
import { rejectBlankSignature } from "./reject-blank-signature";

/** undefined: unchanged. null: removed. string: a new PNG data URL. */
export type DraftImage = string | null | undefined;
export type DraftPicture = { mode: "keep" } | { mode: "remove" } | { mode: "new"; bytes: Uint8Array; sha256: string };

// What one posted picture asks for. A blank picture is a removal; one that is not a PNG is refused.
export function readDraftPicture(picture: DraftImage): DraftPicture {
  if (picture === undefined) return { mode: "keep" };
  if (picture === null) return { mode: "remove" };
  let bytes: Uint8Array;
  try {
    bytes = normaliseSignaturePng(decodeSignaturePng(picture));
  } catch {
    throw new ValidationError("That picture could not be read. Draw it again.");
  }
  try {
    rejectBlankSignature(bytes);
  } catch {
    return { mode: "remove" };
  }
  return { mode: "new", bytes, sha256: createHash("sha256").update(bytes).digest("hex") };
}
