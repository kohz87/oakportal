const BY_MIME: Record<string, string> = {
  "application/pdf": ".pdf",
  "image/png": ".png",
  "image/jpeg": ".jpg",
  "image/gif": ".gif",
  "image/webp": ".webp",
  "text/plain": ".txt",
  "text/csv": ".csv",
  "application/msword": ".doc",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": ".docx",
  "application/vnd.ms-excel": ".xls",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": ".xlsx",
};

// The extension a downloaded file gets: the one on its stored name, in lower case (IMG_1.JPG gives ".jpg"), else the one its file type
// stands for, else none. Only a dot and 1 to 15 letters or digits counts.
export function fileExtension(fileName: string, mimeType: string): string {
  const dot = fileName.lastIndexOf(".");
  const own = dot > 0 ? fileName.slice(dot).toLowerCase() : "";
  if (/^\.[a-z0-9]{1,15}$/.test(own)) return own;
  return BY_MIME[mimeType.toLowerCase()] ?? "";
}
