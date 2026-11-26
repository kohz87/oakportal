import { gunzipSync } from "node:zlib";

// Throws when the bytes are not gzip data; callers report that as a damaged backup.
export function gunzipBytes(bytes: Uint8Array): Uint8Array {
  return new Uint8Array(gunzipSync(bytes));
}
