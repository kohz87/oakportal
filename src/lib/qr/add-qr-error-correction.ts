import { reedSolomonDivisor } from "./reed-solomon-divisor";
import { reedSolomonRemainder } from "./reed-solomon-remainder";
import { BLOCK_COUNT, DATA_CODEWORDS_PER_BLOCK, ECC_CODEWORDS_PER_BLOCK } from "./qr-constants";

// Splits the data codewords into blocks, adds each block's error-correction codewords, and interleaves them as QR requires.
export function addQrErrorCorrection(dataCodewords: number[]): number[] {
  const divisor = reedSolomonDivisor(ECC_CODEWORDS_PER_BLOCK);
  const blocks = Array.from({ length: BLOCK_COUNT }, (_, blockIndex) => {
    const start = blockIndex * DATA_CODEWORDS_PER_BLOCK;
    const data = dataCodewords.slice(start, start + DATA_CODEWORDS_PER_BLOCK);
    return {
      data,
      ecc: reedSolomonRemainder(data, divisor),
    };
  });

  const result: number[] = [];
  for (let index = 0; index < DATA_CODEWORDS_PER_BLOCK; index += 1) {
    blocks.forEach((block) => result.push(block.data[index]));
  }
  for (let index = 0; index < ECC_CODEWORDS_PER_BLOCK; index += 1) {
    blocks.forEach((block) => result.push(block.ecc[index]));
  }
  return result;
}
