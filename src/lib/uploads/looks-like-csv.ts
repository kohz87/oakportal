// A safety check for a CSV upload, which has no signature: the name ends in .csv, the file is 1 byte to the upload limit, it
// decodes as strict UTF-8, and it has no NUL or control character except tab, carriage return and line feed. It is not proof
// of a valid CSV, only proof that the content is plain text.
import { MAX_UPLOAD_BYTES } from "./max-upload-bytes";

export function looksLikeCsv(bytes: Uint8Array, fileName: string): boolean {
  if (!/\.csv$/i.test(fileName.trim())) return false;
  if (bytes.length < 1 || bytes.length > MAX_UPLOAD_BYTES) return false;
  let text: string;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return false;
  }
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (code === 0 || code === 127) return false;
    if (code < 32 && code !== 9 && code !== 10 && code !== 13) return false;
  }
  return true;
}
