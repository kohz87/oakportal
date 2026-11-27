import type { HomeItem } from "./home-item";

const FORM_C = /Form C/;
// The row opens every open Form C deadline, not the one client of the first item.
const FORM_C_HREF = "/deadlines?view=table&status=OPEN&rules=SG_FORM_C";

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
    href: FORM_C_HREF,
    companyId: null,
    companyName: null,
    dayKey,
    folded: true,
  };
  return [...items.filter((item) => !formC.includes(item)), folded];
}
