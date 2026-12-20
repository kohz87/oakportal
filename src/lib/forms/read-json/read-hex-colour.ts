// A hex colour from a stored string, trimmed. "short-or-long" (the default) accepts #rgb or #rrggbb and returns #rrggbb in
// lower case. "long" accepts only #rrggbb and returns it in upper case, as Oakcloud's heading colour. Anything else is null.
export function readHexColour(raw: unknown, form: "short-or-long" | "long" = "short-or-long"): string | null {
  if (typeof raw !== "string") return null;
  const text = raw.trim();
  if (form === "long") return /^#[0-9a-f]{6}$/i.test(text) ? text.toUpperCase() : null;
  if (/^#[0-9a-f]{6}$/i.test(text)) return text.toLowerCase();
  if (/^#[0-9a-f]{3}$/i.test(text)) return "#" + text.slice(1).toLowerCase().split("").map((c) => c + c).join("");
  return null;
}
