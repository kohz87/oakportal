// Words that end a company name without telling two companies apart ("Pte. Ltd.", "Private Limited", "LLP").
export const COMPANY_SUFFIX_WORDS: ReadonlySet<string> = new Set([
  "pte", "ltd", "limited", "private", "pvt", "llp", "lp", "llc", "inc", "incorporated", "corp", "corporation", "co",
  "company", "sdn", "bhd", "plc", "gmbh",
]);
