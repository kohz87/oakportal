// "1 field" or "12 fields".
export function fieldCountText(count: number): string {
  return count + (count === 1 ? " field" : " fields");
}
