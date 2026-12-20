export type FormSort = "updated" | "created" | "name";

const SORTS: readonly FormSort[] = ["updated", "created", "name"];

// The sort named in the URL (?sort=) when it is one of the three, else "updated" (last changed). A repeated parameter uses its first value.
export function readFormSort(value: string | string[] | undefined): FormSort {
  const sort = Array.isArray(value) ? value[0] : value;
  return SORTS.find((known) => known === sort) ?? "updated";
}
