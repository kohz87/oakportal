import { reedSolomonMultiply } from "./reed-solomon-multiply";

// The error-correction codewords of one block: the remainder of its data divided by the generator polynomial.
export function reedSolomonRemainder(data: number[], divisor: number[]): number[] {
  const result = new Array<number>(divisor.length).fill(0);

  for (const value of data) {
    const factor = value ^ result[0];
    result.shift();
    result.push(0);
    divisor.forEach((coefficient, index) => {
      result[index] ^= reedSolomonMultiply(coefficient, factor);
    });
  }

  return result;
}
