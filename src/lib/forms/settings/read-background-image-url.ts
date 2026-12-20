// The background image address. An http or https URL is kept (as its normalised address), and so is a single-slash relative
// path such as /images/a.png. Anything else reads as null: "//host" (protocol relative), other schemes, Oakcloud storage keys,
// and Oakcloud's own storage route /api/storage/..., which Oakportal does not serve (so those old images show nothing).
import { readText } from "@/lib/forms/read-json/read-text";

const NO_LIMIT = Number.POSITIVE_INFINITY;
const HTTP_URL = /^https?:\/\//i;
const RELATIVE_PATH = /^\/(?![/\\])[A-Za-z0-9._~%/-]*$/;
const OAKCLOUD_STORAGE = /^\/api\/storage(\/|$)/i;

export function readBackgroundImageUrl(raw: unknown): string | null {
  const text = readText(raw, NO_LIMIT);
  if (text === null) return null;
  if (HTTP_URL.test(text)) {
    try {
      const url = new URL(text);
      return OAKCLOUD_STORAGE.test(url.pathname) ? null : url.href;
    } catch {
      return null;
    }
  }
  return RELATIVE_PATH.test(text) && !OAKCLOUD_STORAGE.test(text) ? text : null;
}
