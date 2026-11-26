const MAX_LENGTH = 300;

// Shows one leaf value as short text. Long values are cut so one field cannot fill the drawer.
export function formatDiffValue(value: unknown): string {
  if (value === undefined) return "";
  let text: string;
  if (typeof value === "string") text = value;
  else if (value === null || typeof value === "number" || typeof value === "boolean") text = String(value);
  else text = JSON.stringify(value);
  return text.length > MAX_LENGTH ? text.slice(0, MAX_LENGTH) + "…" : text;
}
