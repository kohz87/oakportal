// What the empty company table says. A search that finds nothing says so; the first-use text is only for an unsearched list.
export function companyEmptyText(q: string): { text: string; hint: string } {
  if (q) return { text: "No company matches “" + q + "”", hint: "Check the spelling, or clear the search to see every company." };
  return {
    text: "No companies to show",
    hint: "Add a company or upload a BizFile to start. If you already have companies, change the filters or the company selector.",
  };
}
