import type { HomeItem } from "./home-item";

const FORM_C = /Form C/;

// Several Form C deadlines in one week read as one row: "Form C · N clients", dated at the earliest. A single one stays as it is.
export function foldFormCItems(items: readonly HomeItem[]): HomeItem[] {
  const formC = items.filter((item) => item.source === "week-deadline" && FORM_C.test(item.title));
  const first = formC[0];
  if (formC.length < 2 || first === undefined) return [...items];
  const dayKey = formC.map((item) => item.dayKey).filter((key): key is string => key !== null).sort()[0] ?? null;
  const folded: HomeItem = {
    ...first,
    id: "week-form-c",
    title: "Form C · " + formC.length + " clients",
    context: "Corporate income tax return",
    companyId: null,
    companyName: null,
    dayKey,
    folded: true,
  };
  return [...items.filter((item) => !formC.includes(item)), folded];
}
