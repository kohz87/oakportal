// What a contact sorts on under a column key: the type as the words the table shows, otherwise the stored value.
export function contactSortValue(row: { fullName: string; contactType: string; nationality: string | null }, key: string): unknown {
  if (key === "contactType") return row.contactType === "CORPORATE" ? "Corporate" : "Individual";
  return (row as Record<string, unknown>)[key];
}
