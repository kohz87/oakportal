// A file name that is safe on every system: no < > : " / \ | ? *, control characters or text-direction marks (which can disguise an
// ending), spaces collapsed, dots and spaces trimmed at the ends, the stem at most 180 characters, the extension kept only when it
// is a dot and 1 to 15 lower-case letters or digits, 220 characters in all. An empty stem takes the fallback stem, then "file".
const UNSAFE = /[<>:"/\\|?*\u0000-\u001F\u007F\u061C\u200E\u200F\u202A-\u202E\u2066-\u2069]/g;

export function safeFileName(stem: string, extension: string, fallbackStem: string): string {
  const ext = /^\.[a-z0-9]{1,15}$/.test(extension) ? extension : "";
  const maxStem = Math.min(180, 220 - ext.length);
  const pick = (text: string): string =>
    text
      .replace(UNSAFE, "")
      .replace(/\s+/g, " ")
      .trim()
      .replace(/^[. ]+|[. ]+$/g, "")
      .slice(0, maxStem)
      .replace(/[. ]+$/g, "");
  return (pick(stem) || pick(fallbackStem) || "file") + ext;
}
