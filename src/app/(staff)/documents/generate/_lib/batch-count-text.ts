// The line beside Next: how many documents the batch will make once a company is picked, and what is missing until then.
export function batchCountText(templates: number, companies: number): string {
  if (templates === 0) return "Nothing chosen yet";
  const chosen = templates + (templates === 1 ? " template" : " templates");
  if (companies === 0) return chosen + " chosen · pick a company next";
  const documents = templates * companies;
  return documents + (documents === 1 ? " document" : " documents");
}
