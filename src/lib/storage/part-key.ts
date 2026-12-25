// Where a file is written until it is complete. Nothing reads this key; a crash can leave one behind, and it only wastes space.
export function partKey(key: string): string {
  return key + ".part";
}
