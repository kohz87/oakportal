// Bytes held in memory as a stream of pieces, for readers that take a stream.
export async function* piecesOf(bytes: Uint8Array, size = 1000): AsyncGenerator<Uint8Array, void, void> {
  for (let at = 0; at < bytes.byteLength; at += size) yield bytes.subarray(at, at + size);
}
