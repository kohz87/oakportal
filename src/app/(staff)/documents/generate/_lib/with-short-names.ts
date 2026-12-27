import { shortCompanyName } from "@/lib/labels/short-company-name";

// A sentence with each company by its short name, unless two of the batch have the same one. A name with a full stop at its end ("Pte. Ltd.") may have ended a sentence with it, before a capital letter: the short name then has one of its own.
export function withShortNames(text: string, companies: readonly string[]): string {
  const isAlone = (name: string) => companies.filter((other) => shortCompanyName(other) === shortCompanyName(name)).length === 1;
  return companies.filter(isAlone).reduce((said, name) => {
    const [first, ...rest] = said.split(name);
    return first + rest.map((after) => shortCompanyName(name) + (name.endsWith(".") && /^ \p{Lu}/u.test(after) ? "." : "") + after).join("");
  }, text);
}
