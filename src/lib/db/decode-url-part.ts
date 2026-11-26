// Percent-decodes one part of a connection string. The message names the setting, never the value.
export function decodeUrlPart(value: string, label: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    throw new Error(`${label} has a badly encoded part`);
  }
}
