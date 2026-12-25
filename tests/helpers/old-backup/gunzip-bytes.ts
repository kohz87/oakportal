import { gunzipSync } from "node:zlib";

// Throws when the bytes are not gzip data; callers report that as a damaged backup. With maxBytes, unpacking stops (a RangeError with
// code ERR_BUFFER_TOO_LARGE) as soon as the output would pass it, so a huge archive never fills memory.
export function gunzipBytes(bytes: Uint8Array, maxBytes?: number): Uint8Array {
  return new Uint8Array(gunzipSync(bytes, maxBytes === undefined ? {} : { maxOutputLength: Math.max(1, maxBytes) }));
}
