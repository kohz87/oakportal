// Says who was taken out of a letter because they left the company: "ZZ Tan is no longer one of the company's people, so they were taken out of
// this letter." Empty when nobody was.
export function leftPeopleText(names: readonly string[]): string {
  const known = [...new Set(names)];
  if (known.length === 0) return "";
  const said = known.length === 1 ? known[0]! : known.slice(0, -1).join(", ") + " and " + known.at(-1)!;
  return said + (known.length === 1 ? " is" : " are") + " no longer listed for this company, so they were taken out of this letter.";
}
