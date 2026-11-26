// Encodes each folder or file name and joins them with "/" for a Graph path.
export function encodePathSegments(segments: readonly string[]): string {
  return segments.map((segment) => encodeURIComponent(segment)).join("/");
}
