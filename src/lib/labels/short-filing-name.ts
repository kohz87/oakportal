// A filing name without its bracketed detail, as the overview shows it: "Corporate income tax return (Form C / C-S /
// C-S Lite)" reads "Corporate income tax return".
export function shortFilingName(name: string): string {
  const short = name.replace(/\s*\([^)]*\)/g, "").replace(/\s{2,}/g, " ").trim();
  return short || name;
}
