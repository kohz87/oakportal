// The words the signed PDF prints for one box: a tick is an X, an empty box prints nothing. The page of a later signer shows the same.
export function printedFieldText(type: string, value: string | null): string {
  if (type === "CHECKBOX") return value === "on" ? "X" : "";
  return value ?? "";
}
