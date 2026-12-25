import { pipeline } from "node:stream/promises";
import { createGunzip } from "node:zlib";

const CHUNK_BYTES = 256 * 1024;

// Unpacks gzip bytes as they arrive. zlib works on another thread, so the site keeps answering. Throws when the bytes are not gzip data
// or end too early.
export async function* gunzipStream(source: AsyncIterable<Uint8Array>): AsyncGenerator<Uint8Array, void, void> {
  const gunzip = createGunzip({ chunkSize: CHUNK_BYTES });
  const fed = pipeline(source, gunzip);
  // A failure reaches the reader through gunzip itself; this only keeps it from being reported twice.
  fed.catch(() => undefined);
  yield* gunzip as AsyncIterable<Uint8Array>;
  await fed;
}
