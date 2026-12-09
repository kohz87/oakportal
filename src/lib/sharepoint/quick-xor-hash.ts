// Microsoft's QuickXorHash (the content hash Graph guarantees for OneDrive for work or school, which SharePoint libraries use), as the base64 text Graph shows in
// file.hashes.quickXorHash. A 160-bit register: byte i is XORed in at bit position (i * 11) mod 160, wrapping round the end; then the length of the
// data (8 bytes, little-endian) is XORed into bytes 12 to 19 of the 20-byte result. Whole data at once, which equals the reference's chunked calls.
// https://learn.microsoft.com/en-us/onedrive/developer/code-snippets/quickxorhash (reference C# code and pseudocode; the page gives no test vector)
// https://learn.microsoft.com/en-us/graph/api/resources/hashes (the value is base64)
const WIDTH_BYTES = 20;
const WIDTH_BITS = 160;
const SHIFT = 11;

export function quickXorHash(bytes: Uint8Array): string {
  const block = new Uint8Array(WIDTH_BYTES);
  let position = 0;
  for (let i = 0; i < bytes.byteLength; i++) {
    const shifted = bytes[i]! << (position & 7);
    const at = position >> 3;
    block[at] = block[at]! ^ (shifted & 0xff);
    const next = (at + 1) % WIDTH_BYTES;
    block[next] = block[next]! ^ (shifted >> 8);
    position += SHIFT;
    if (position >= WIDTH_BITS) position -= WIDTH_BITS;
  }
  let length = BigInt(bytes.byteLength);
  for (let i = 0; i < 8; i++) {
    const at = WIDTH_BYTES - 8 + i;
    block[at] = block[at]! ^ Number(length & 0xffn);
    length >>= 8n;
  }
  return Buffer.from(block).toString("base64");
}
