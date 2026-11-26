// JSON has no BigInt form, so a BigInt is written as its decimal text. Dates already serialise as ISO text.
export function backupJsonReplacer(_key: string, value: unknown): unknown {
  return typeof value === "bigint" ? value.toString() : value;
}
