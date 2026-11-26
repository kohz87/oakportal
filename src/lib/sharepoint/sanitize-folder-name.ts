// Characters SharePoint refuses in a name (quotes, * : < > ? / \ |) plus control characters.
const INVALID_CHARS = /[\x00-\x1f\x7f"*:<>?/\\|]/g;
const MAX_NAME_LENGTH = 120;

// Makes one folder or file name safe for SharePoint: no forbidden characters, no trailing dots,
// no reserved names. Throws when nothing usable is left.
export function sanitizeFolderName(raw: string): string {
  let name = raw.replace(INVALID_CHARS, " ").replace(/\s+/g, " ").trim().replace(/\.+$/, "").trim();
  name = name.slice(0, MAX_NAME_LENGTH).trim();
  if (name === "" || name === "." || name === "..") {
    throw new Error("The name is empty once the characters SharePoint does not allow are removed.");
  }
  if (/^_vti_/i.test(name) || name.toLowerCase() === "forms") {
    name = name + " (client)";
  }
  return name;
}
