// Constants of the QR code drawn on the certificate: Version 6, error-correction level M, mask 0, byte mode.
// Ported from Oakcloud's lib/qr-matrix.ts (the same algorithm and values).
export const QR_VERSION = 6;
export const QR_SIZE = 17 + QR_VERSION * 4;
export const DATA_CODEWORDS = 108;
export const BLOCK_COUNT = 4;
export const DATA_CODEWORDS_PER_BLOCK = 27;
export const ECC_CODEWORDS_PER_BLOCK = 16;
export const MAX_BYTE_PAYLOAD = 106;

export interface QrMatrix {
  size: number;
  modules: boolean[][];
}
