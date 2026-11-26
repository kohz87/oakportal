// The storage key behind a letterhead image address, or null when it is not a file Oakcloud stored itself (an external
// https address, or anything that could leave the uploads folder). Oakcloud serves its own files at /api/storage/<key>.
export function letterheadImageKey(url: unknown): string | null {
  if (typeof url !== "string") return null;
  const trimmed = url.trim();
  if (trimmed === "" || /^[a-z][a-z0-9+.-]*:/i.test(trimmed) || trimmed.startsWith("//")) return null;
  let key = trimmed.replace(/^\/+/, "");
  if (key.startsWith("api/storage/")) {
    try {
      key = decodeURIComponent(key.slice("api/storage/".length));
    } catch {
      return null;
    }
  }
  return key === "" || key.split("/").some((part) => part === ".." || part === "") ? null : key;
}
