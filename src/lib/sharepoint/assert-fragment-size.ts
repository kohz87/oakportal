import { UPLOAD_FRAGMENT_LIMIT_BYTES, UPLOAD_FRAGMENT_UNIT_BYTES } from "./graph-constants";

// Graph needs every fragment to be a multiple of 320 KiB and less than 60 MiB.
export function assertFragmentSize(bytes: number): void {
  const valid =
    Number.isInteger(bytes) &&
    bytes > 0 &&
    bytes % UPLOAD_FRAGMENT_UNIT_BYTES === 0 &&
    bytes < UPLOAD_FRAGMENT_LIMIT_BYTES;
  if (!valid) {
    throw new RangeError("An upload fragment must be a multiple of 320 KiB and less than 60 MiB.");
  }
}
