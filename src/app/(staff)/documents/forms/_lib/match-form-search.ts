// Whether a form matches the text in the search box: its name, tags or description, ignoring case. An empty search matches all.
export function matchFormSearch(form: { title: string; tags: readonly string[]; description?: string | null }, search: string): boolean {
  const text = search.trim().toLowerCase();
  if (text === "") return true;
  return [form.title, form.description ?? "", ...form.tags].some((part) => part.toLowerCase().includes(text));
}
