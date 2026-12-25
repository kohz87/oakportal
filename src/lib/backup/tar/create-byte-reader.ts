export interface ByteReader {
  // The next piece, at most `max` bytes. Null at the end.
  some(max: number): Promise<Uint8Array | null>;
  // Exactly `size` bytes as one piece, or null when fewer are left.
  exactly(size: number): Promise<Uint8Array | null>;
}

// Takes bytes that arrive in pieces of any size and hands them out in the sizes the reader asks for.
export function createByteReader(source: AsyncIterable<Uint8Array>): ByteReader {
  const pieces = source[Symbol.asyncIterator]();
  let held: Uint8Array = new Uint8Array(0);
  const some = async (max: number): Promise<Uint8Array | null> => {
    while (held.byteLength === 0) {
      const next = await pieces.next();
      if (next.done) return null;
      held = next.value;
    }
    const piece = held.subarray(0, max);
    held = held.subarray(piece.byteLength);
    return piece;
  };
  return {
    some,
    exactly: async (size) => {
      const out = new Uint8Array(size);
      let filled = 0;
      while (filled < size) {
        const piece = await some(size - filled);
        if (piece === null) return null;
        out.set(piece, filled);
        filled += piece.byteLength;
      }
      return out;
    },
  };
}
