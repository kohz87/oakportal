// The stamps of saved ID numbers the page was drawn with, one per repeating section (idstamp:<start key>).
export function readIdStamps(form: FormData): Record<string, string> {
  const stamps: Record<string, string> = {};
  for (const [name, value] of form.entries()) {
    if (name.startsWith("idstamp:") && typeof value === "string") stamps[name.slice(8)] = value.slice(0, 64);
  }
  return stamps;
}
