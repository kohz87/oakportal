// The key of a question of the second, third … resolution from one clause ("custom.bank" is "custom.r2_bank"). The mark stands in front, because the end of a key says what kind
// of value it holds ("_time", "_shares").
export function copyKey(key: string, copy: number): string {
  const [head, ...rest] = key.split(".");
  return head === "custom" && rest.length > 0 ? "custom.r" + copy + "_" + rest.join(".") : "r" + copy + "_" + key;
}
