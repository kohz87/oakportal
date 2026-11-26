// An attachment header with an ASCII-only file name, so odd characters cannot break the header.
export function contentDisposition(fileName: string): string {
  const safe = fileName.replace(/[^A-Za-z0-9._-]/g, "-");
  return 'attachment; filename="' + safe + '"';
}
