// Appends the low `length` bits of `value` to the bit list, most significant first.
export function appendBits(target: number[], value: number, length: number): void {
  for (let i = length - 1; i >= 0; i -= 1) {
    target.push((value >>> i) & 1);
  }
}
