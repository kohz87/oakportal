import { encodePathSegments } from "./encode-path-segments";

// The Graph path of an item in a drive, relative to v1.0. An empty segment list is the library root.
// Example: driveItemPath("b!x", ["Clients", "Kopi Lane"], "/children").
export function driveItemPath(driveId: string, segments: readonly string[], suffix: string): string {
  const base = "/drives/" + encodeURIComponent(driveId) + "/root";
  if (segments.length === 0) return base + suffix;
  return base + ":/" + encodePathSegments(segments) + ":" + suffix;
}
