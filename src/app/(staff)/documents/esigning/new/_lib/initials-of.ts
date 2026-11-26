// Up to two initials for a name, skipping honorifics such as "Dr." and "Mr.".
export function initialsOf(name: string): string {
  const words = name
    .replace(/^(dr|mr|mrs|ms|mdm|prof)\.?\s+/i, "")
    .split(/\s+/)
    .filter(Boolean);
  return words
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join("");
}
