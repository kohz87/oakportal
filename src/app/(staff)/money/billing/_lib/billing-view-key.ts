// Identifies one view of the billing list: tab, filters, sort and page. The row selection is keyed on it, so ticks never carry over to a view where those rows are not on screen.
export function billingViewKey(listHref: string, sort: { key: string; dir: string } | undefined, page: number): string {
  return listHref + "|" + (sort ? sort.key + ":" + sort.dir : "") + "|" + page;
}
