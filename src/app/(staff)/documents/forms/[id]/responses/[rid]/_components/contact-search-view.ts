export type ContactRow = { id: string; name: string; email: string | null };

// The last answer of the contact search, with the text it answers.
export type ContactSearch = { text: string; rows: ContactRow[]; failed: boolean };

// What the Link contact dialog shows for the text in the box. An answer to an older text shows nothing, so a contact that does
// not match what is typed cannot be clicked, and "No contact matches" is only said once this text has been searched.
export function contactSearchView(search: ContactSearch, query: string): { rows: ContactRow[]; note: string | null } {
  const text = query.trim();
  if (!text || search.text !== text) return { rows: [], note: null };
  if (search.failed) return { rows: [], note: "Could not search. Try again." };
  return { rows: search.rows, note: search.rows.length === 0 ? "No contact matches." : null };
}
