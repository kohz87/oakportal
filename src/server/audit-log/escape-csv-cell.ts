// Quotes one CSV cell. A value that starts like a spreadsheet formula gets an apostrophe in front, so it is read as text.
export function escapeCsvCell(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? "'" + value : value;
  return '"' + safe.replace(/"/g, '""') + '"';
}
