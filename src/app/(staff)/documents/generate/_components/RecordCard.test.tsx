import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { findElements } from "../../../../../../tests/helpers/find-elements";
import type { CompanyAnswers } from "@/lib/templates/company-answers/company-answer-types";
import type { ConfigureDetails } from "@/server/generation/sources/load-configure-details";
import type { RecordList } from "../_lib/record-lists";
import { RecordCard } from "./RecordCard";
import { RecordCompany } from "./RecordCompany";
import { ReviewRecordCard } from "./ReviewRecordCard";

const [A, B] = [{ id: "a", name: "ZZ Kopi", uen: "1" }, { id: "b", name: "ZZ Orchid", uen: "2" }];
const ADDRESS = "company.registeredAddress";
const HAS: ConfigureDetails[string] = { missing: [], people: {}, record: [{ key: "company.name", value: "ZZ Kopi" }, { key: ADDRESS, value: "1 ZZ Road" }] };
const LACKS: ConfigureDetails[string] = { ...HAS, missing: [ADDRESS], record: [HAS.record[0]!, { key: ADDRESS, value: null }] };
const base = { answers: {}, changes: {}, lists: [] as RecordList[], asksOf: () => ({ questions: [], printed: new Set<string>() }), loading: false, error: null, onChange: vi.fn(), onUseList: vi.fn(), onReadAgain: vi.fn() };
const show = (props: Partial<Parameters<typeof RecordCard>[0]>) => renderToStaticMarkup(<RecordCard companies={[A!]} details={{ a: HAS }} {...base} {...props} />);

describe("RecordCard", () => {
  it("shows each field with its value, and a blank with a link to the company in a new tab", () => {
    const html = show({ details: { a: LACKS } });
    expect(html).toContain("From the company record");
    expect(html).toContain("ZZ Kopi</span>");
    expect(html).toContain("Not on record");
    expect(html).toMatch(/<a[^>]*href="\/companies\/a"/);
    expect(html).toContain('target="_blank"');
    expect(show({})).not.toContain("Not on record");
  });

  it("marks a changed value, keeps the record's in view, and offers it back", () => {
    const html = show({ answers: { a: { [ADDRESS]: { text: "2 ZZ Quay" } } } });
    expect(html).toContain("2 ZZ Quay");
    expect(html).toContain("Changed for these documents");
    expect(html).toContain("The record has: 1 ZZ Road");
    expect(html).toContain('aria-label="Use the record&#x27;s Registered address for ZZ Kopi"');
    expect(html).toContain('maxLength="500"');
  });

  it("says whose value a box holds when several companies are on the page, and what a new name leaves as it is", () => {
    const answers = { a: { "company.name": { text: "ZZ New" }, [ADDRESS]: { text: "2 ZZ Quay" } } };
    expect(show({ answers })).not.toContain("(ZZ Kopi)");
    expect(show({ answers })).toContain("The titles of the documents keep the name on record.");
    expect(show({ answers, companies: [A!, B!], details: { a: HAS, b: HAS } })).toContain("Registered address (ZZ Kopi)");
  });

  it("shows how a Word template prints a change, and a change that nothing prints with its way back", () => {
    const upper: ConfigureDetails[string] = { ...HAS, record: [{ key: "company.name", value: "ZZ KOPI", plain: "ZZ Kopi", styles: [{ textCase: "upper", dateFormat: null }] }] };
    const answers = { a: { "company.name": { text: "ZZ New" }, "company.auditorName": { text: "ZZ Audit" } } };
    const html = show({ details: { a: upper }, answers });
    expect(html).toContain("Prints as: ZZ NEW");
    expect(html).toContain("These documents don&#x27;t use it, so it changes nothing.");
    expect(html).toContain('aria-label="Use the record&#x27;s Auditor for ZZ Kopi"');
    expect(html.match(/title="Changed for these documents"/g)).toHaveLength(1);
    expect(show({ details: { a: upper }, answers, changes: answers })).toContain("it decides which sections they have");
  });

  // An answer for the company picked before is by company, so it never stands under another one.
  it("shows nothing of the company picked before while the new one's record is read", () => {
    const html = show({ companies: [B!], loading: true });
    expect(html).toContain("Reading the record…");
    expect(html).toContain("ZZ Orchid");
    expect(html).not.toMatch(/ZZ Kopi|1 ZZ Road/);
  });

  it("folds several companies to a line each, with what needs a look", () => {
    const html = show({ companies: [A!, B!], details: { a: LACKS, b: { ...HAS, record: [{ key: "company.name", value: "ZZ Orchid" }, HAS.record[1]!] } }, answers: { b: { [ADDRESS]: { text: "2 ZZ Quay" } } } });
    expect(html.match(/<details/g)).toHaveLength(2);
    expect(html).not.toContain("<details open");
    expect(html).toContain("1 not on record</span>");
    expect(html).toContain("1 changed</span>");
  });

  it("sends a change and a list back for the right company", () => {
    const [onChange, onUseList] = [vi.fn(), vi.fn()];
    const tree = RecordCard({ ...base, companies: [A!, B!], details: {}, loading: true, onChange, onUseList });
    const second = findElements(tree, (element) => element.type === RecordCompany)[1]!.props as unknown as Parameters<typeof RecordCompany>[0];
    second.onChange(ADDRESS, "2 ZZ Quay");
    second.onUseList("repeat.directors");
    expect(onChange).toHaveBeenCalledWith("b", ADDRESS, "2 ZZ Quay");
    expect(onUseList).toHaveBeenCalledWith("b", "repeat.directors");
  });

  it("is left out when no document takes anything from a record, but says when the records could not be read", () => {
    const nothing = { a: { missing: [], people: {}, record: [] } };
    expect(show({ details: nothing })).toBe("");
    expect(show({ details: {}, error: "ZZ could not be read" })).toContain("ZZ could not be read");
  });
});

describe("ReviewRecordCard", () => {
  const review = (changes: CompanyAnswers, lists: RecordList[] = []) => renderToStaticMarkup(<ReviewRecordCard companies={[A!, B!]} details={{ a: HAS }} changes={changes} loading={false} lists={lists} />);

  it("lists only what was changed, by company, with the record's value", () => {
    expect(review({})).toBe("");
    expect(review({ a: { [ADDRESS]: { text: "1 ZZ Road" } } })).toBe("");
    const html = review({ a: { [ADDRESS]: { text: "2 ZZ Quay" } } }, [{ companyId: "b", tag: "t", label: "Directors", names: ["ZZ Lim"], changed: true }]);
    expect(html).toContain("2 ZZ Quay");
    expect(html).toContain("The record has: 1 ZZ Road");
    expect(html).toContain("ZZ Lim");
    expect(html).not.toContain("Company name");
  });

  it("does not say that a change prints when it only decides a section, and leaves out one nothing uses", () => {
    const html = review({ a: { "company.auditorName": { text: "ZZ New" } } });
    expect(html).toContain("ZZ New");
    expect(html).toContain("Not printed: it only decides which sections there are");
    expect(html).not.toMatch(/print instead|prints instead/);
  });

  it("shows a change before the record has been read", () => {
    expect(review({ b: { [ADDRESS]: { text: "2 ZZ Quay" } } })).toContain("2 ZZ Quay");
  });
});
