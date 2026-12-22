// The page a person typed in the "Go to page" box. Spaces around it and commas inside it are dropped; only digits count, and the
// number must be a page that exists (1 to pageCount). Anything else gives null.
export function readJumpPage(text: string, pageCount: number): number | null {
  const digits = text.trim().replace(/,/g, "");
  if (!/^\d+$/.test(digits)) return null;
  const page = Number(digits);
  return Number.isSafeInteger(page) && page >= 1 && page <= pageCount ? page : null;
}
