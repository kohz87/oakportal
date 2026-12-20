// A CSV value trimmed and cut to its column limit. A missing value is ''.
export function trimAcraValue(value: string | undefined, maxLength: number): string {
  return (value ?? "").trim().slice(0, maxLength);
}
