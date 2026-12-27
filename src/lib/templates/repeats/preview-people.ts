import type { TemplateDataInput } from "@/lib/templates/build-template-data-types";
import { buildOakDocItems } from "@/lib/templates/oak-doc/build-oak-doc-items";
import { humanizeEnum } from "@/lib/labels/humanize-enum";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import { isAgreementRepeat } from "@/lib/templates/agreement/is-agreement-repeat";
import { SAMPLE_AGREEMENT_PEOPLE } from "@/lib/templates/agreement/sample-agreement-people";
import { personRule } from "./person-rule";
import { personRuleHolds } from "./person-rule-holds";
import { repeatListTag } from "./repeat-list-tag";
import { samplePerson } from "./sample-person";
import { toRepeatRows, type RepeatPerson } from "./to-repeat-rows";

// The lists the preview of a template prints: the sample company's directors and shareholders, its primary contact in every list of contacts, made-up signers and representatives, and one resolution that shows its two
// fields. Where the company has nobody in a list, somebody made up stands in, whose name says so (sample-person.ts), so that no repeated section and no {{#each}} of it is missing from the preview. Nobody made up is put among real people: a section for others than them stays out, as in a document.
export function previewPeople(sections: readonly SectionAttrs[], { company, contact }: Pick<TemplateDataInput, "company" | "contact">): Record<string, unknown> {
  const items = buildOakDocItems(company);
  const directors = toRepeatRows(items["repeat.directors"] ?? []);
  const lists: Record<string, RepeatPerson[]> = {};
  const others: Record<string, unknown> = {};
  // The lists without anybody of the company.
  const madeUp = new Set<string>();
  const start = ({ repeat, posts }: SectionAttrs, tag: string): readonly RepeatPerson[] => {
    if (isAgreementRepeat(repeat)) return SAMPLE_AGREEMENT_PEOPLE[repeat];
    if (repeat === "contacts") return contact ? [{ key: "sample", values: { "contact.name": contact.name, "contact.email": contact.email ?? "", "contact.phone": contact.phone ?? "" } }] : [];
    if (repeat !== "officers") return toRepeatRows(items[tag] ?? []);
    // The sample company's directors stand in for its officers, unless the section is for other posts.
    return posts?.length && !posts.includes("director") ? [] : directors.map((row) => ({ ...row, values: Object.fromEntries(Object.entries(row.values).map(([key, value]) => [key.replace(/^director\./, "officer."), value])) }));
  };
  for (const attrs of sections) {
    const { repeat, posts } = attrs;
    const tag = repeatListTag(attrs);
    if (tag === null || repeat === null) continue;
    if (repeat === "resolutions") {
      others["resolution.items"] = "## {{resolution.heading}}\n{{resolution.wording}}";
      continue;
    }
    const rows = (lists[tag] ??= [...start(attrs, tag)]);
    if (rows.length === 0 || isAgreementRepeat(repeat)) madeUp.add(tag);
    if (!madeUp.has(tag) || rows.some((row) => personRuleHolds(attrs, row))) continue;
    const made = samplePerson(repeat, rows.length + 1, personRule(attrs));
    const post = repeat === "officers" && attrs.rule?.field !== "officer.role" ? posts?.[0] : undefined;
    rows.push(post ? { ...made, values: { ...made.values, "officer.role": humanizeEnum(post.replace(/-/g, "_").toUpperCase()) } } : made);
  }
  const officer = samplePerson("officers", 1).values;
  const holder = samplePerson("shareholders", 1).values;
  if (company.officers.length === 0) others.officers = [{ ...Object.fromEntries(Object.entries(officer).map(([key, value]) => [key.split(".")[1]!, value])), idNumber: officer["officer.identificationNumber"] }];
  if (company.shareholders.length === 0) others.shareholders = [{ name: holder["shareholder.name"], shareClass: holder["shareholder.shareClass"], shares: holder["shareholder.numberOfShares"], percentage: holder["shareholder.percentageHeld"] }];
  return { ...others, ...lists };
}
