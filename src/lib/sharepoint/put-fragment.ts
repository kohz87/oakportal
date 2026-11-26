import type { ByteRange } from "./chunk-ranges";
import { contentRangeHeader } from "./content-range-header";
import { GRAPH_TIMEOUT_MS } from "./graph-constants";

// PUTs one fragment to the upload URL. No Authorization header: the URL carries its own authority.
export function putFragment(uploadUrl: string, bytes: Uint8Array, range: ByteRange, totalBytes: number): Promise<Response> {
  return fetch(uploadUrl, {
    method: "PUT",
    headers: { "Content-Range": contentRangeHeader(range, totalBytes) },
    body: new Uint8Array(bytes),
    signal: AbortSignal.timeout(GRAPH_TIMEOUT_MS),
  });
}
