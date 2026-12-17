// Multiplies two numbers in the Reed-Solomon field GF(2^8) used by QR codes, for the error-correction codewords of the certificate's QR code.
export function reedSolomonMultiply(x: number, y: number): number {
  let z = 0;
  for (let i = 7; i >= 0; i -= 1) {
    z = (z << 1) ^ ((z >>> 7) * 0x11d);
    z ^= ((y >>> i) & 1) * x;
  }
  return z;
}
