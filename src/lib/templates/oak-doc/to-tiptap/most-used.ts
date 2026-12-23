// The value with the most weight, the first of them when two have as much. Values with one key are the same.
export function mostUsed<T>(all: Iterable<readonly [key: string, weight: number, value: T]>): T | undefined {
  const count = new Map<string, { weight: number; value: T }>();
  for (const [key, weight, value] of all) count.set(key, { weight: (count.get(key)?.weight ?? 0) + weight, value });
  return [...count.values()].reduce<{ weight: number; value: T } | undefined>((best, one) => (best && best.weight >= one.weight ? best : one), undefined)?.value;
}
