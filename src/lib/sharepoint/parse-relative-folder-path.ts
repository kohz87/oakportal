import { avoidBlockedName } from "./avoid-blocked-name";
import { MAX_PATH_LENGTH, MAX_SEGMENT_LENGTH } from "./sharepoint-constants";

const INVALID_CHARACTERS = /["*:<>?|\\\u0000-\u001f\u007f]/;
const DRIVE_PATH = /^[a-zA-Z]:([/\\]|$)/;

// The folders of a template's route below the company's folder ("Deeds/Share transfers" gives two), or null when the route is blank or not usable.
// Follows Oakcloud's parseSharePointRelativeFolderPath (src/lib/sharepoint/relative-folder-path.ts): relative only, no empty, "." or ".." segments, no
// characters SharePoint refuses, no segment ending in a period, each segment at most 255 and the whole path at most 400 characters, and no name SharePoint blocks (CON, desktop.ini and the like: Oakcloud has no such check).
// https://support.microsoft.com/en-us/office/restrictions-and-limitations-in-onedrive-and-sharepoint-64883a5d-228e-48f5-b3d2-eb39e07630fa
export function parseRelativeFolderPath(value: string | null): string[] | null {
  const trimmed = (value ?? "").trim().replace(/\\/g, "/");
  if (trimmed === "" || trimmed.startsWith("/") || trimmed.endsWith("/") || trimmed.startsWith("~/") || DRIVE_PATH.test(trimmed) || /^https?:\/\//i.test(trimmed)) return null;
  const segments = trimmed.split("/").map((segment) => segment.trim());
  for (const segment of segments) {
    if (segment === "" || segment === "." || segment === ".." || INVALID_CHARACTERS.test(segment) || segment.endsWith(".") || segment.length > MAX_SEGMENT_LENGTH || avoidBlockedName(segment) !== segment) return null;
  }
  return segments.join("/").length > MAX_PATH_LENGTH ? null : segments;
}
