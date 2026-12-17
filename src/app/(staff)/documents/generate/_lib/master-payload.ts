// The shared values as they are sent: an unticked yes-or-no box means no, not "not answered".
export function masterPayload(keys: readonly string[], values: Readonly<Record<string, string>>, specs: readonly { key: string; type: string }[]): Record<string, string> {
  const yesNo = new Set(specs.filter((spec) => spec.type === "boolean").map((spec) => spec.key));
  return Object.fromEntries(keys.map((key) => [key, values[key] || (yesNo.has(key) ? "no" : "")]));
}
