// Negative when a is older than b, positive when newer, 0 when equal. Compares major, then minor, then patch as numbers (1.10.0 is newer than 1.9.0).
export function compareVersions(a: readonly number[], b: readonly number[]): number {
  for (let index = 0; index < 3; index += 1) {
    const difference = (a[index] ?? 0) - (b[index] ?? 0);
    if (difference !== 0) return difference;
  }
  return 0;
}
