// The search text and page number from the URL. A repeated key takes its first value; text is cut to 100 characters and a page
// that is not a whole number from 1 becomes page 1, so a stale link shows the list instead of an error.
export function readQuestionSearch(params: Record<string, string | string[] | undefined>): { q: string; page: number } {
  const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? "";
  const page = Number(first(params.page));
  return { q: first(params.q).trim().slice(0, 100), page: Number.isInteger(page) && page >= 1 ? page : 1 };
}
