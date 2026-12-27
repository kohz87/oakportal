// The key of somebody an agreement names, as every list of people has it: a post of the company is kept by its bare id ("abc" is "officer:abc"), somebody from the contacts as "contact:<id>".
export function agreementPersonKey(id: string): string {
  return id.startsWith("contact:") ? id : "officer:" + id;
}
