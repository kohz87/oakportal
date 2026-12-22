// The sentence for where the company comes from, in plain words.
export function companyFromSentence(companyFrom: string): string {
  if (companyFrom === "draft") return "The company is the one the response was started from.";
  if (companyFrom === "contact") return "The company is the contact's only company.";
  return "The company is found by the UEN given in the answer to " + companyFrom.slice("answer:".length) + ".";
}
