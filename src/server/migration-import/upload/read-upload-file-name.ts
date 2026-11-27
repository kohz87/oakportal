const DEFAULT_NAME = "backup.oakbackup";
const MAX_LENGTH = 255;

// The file name the browser sends in x-oakbackup-name (URI-encoded). It is only ever stored after sanitizing.
export function readUploadFileName(headers: Headers): string {
  const raw = headers.get("x-oakbackup-name");
  if (!raw) return DEFAULT_NAME;
  try {
    return decodeURIComponent(raw).slice(0, MAX_LENGTH) || DEFAULT_NAME;
  } catch {
    return DEFAULT_NAME;
  }
}
