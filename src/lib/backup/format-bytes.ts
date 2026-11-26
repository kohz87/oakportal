const KB = 1024;
const MB = KB * 1024;
const GB = MB * 1024;

// Sizes as the backup screen shows them: "512 B", "3.4 KB", "226 MB", "1.2 GB".
export function formatBytes(bytes: number | bigint): string {
  const value = Number(bytes);
  if (!Number.isFinite(value) || value < 0) throw new RangeError("A size is a non-negative number of bytes.");
  const oneDecimal = (n: number) => (Math.round(n * 10) / 10).toString();
  if (value < KB) return Math.round(value) + " B";
  if (value < MB) return oneDecimal(value / KB) + " KB";
  if (value < GB) return (value / MB < 10 ? oneDecimal(value / MB) : Math.round(value / MB).toString()) + " MB";
  return oneDecimal(value / GB) + " GB";
}
