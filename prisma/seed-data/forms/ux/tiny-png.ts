// The 1 by 1 PNG that the made-up uploads carry. Real PNG bytes, so storage and any sniffing both see an image.
const TINY_PNG_BASE64 = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

export const TINY_PNG_BYTES: Uint8Array = new Uint8Array(Buffer.from(TINY_PNG_BASE64, "base64"));
