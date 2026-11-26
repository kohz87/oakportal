// Reads an octal tar field. Trailing NUL and space padding is allowed; any other character means the archive is damaged.
export function parseTarOctal(field: Uint8Array): number {
  const text = Buffer.from(field).toString("ascii").replace(/[\0 ]+$/, "").trim();
  if (text === "") return 0;
  if (!/^[0-7]+$/.test(text)) throw new Error("Backup archive is damaged.");
  return parseInt(text, 8);
}
