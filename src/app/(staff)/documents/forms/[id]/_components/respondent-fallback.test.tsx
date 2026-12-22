import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { BuilderResponsesPanel } from "../builder/_components/BuilderResponsesPanel";
import { draftSortValue } from "../_lib/draft-sort-value";
import { FormDraftsTable } from "./FormDraftsTable";
import { FormResponsesTable } from "./FormResponsesTable";

vi.mock("../actions/delete-responses-action", () => ({ deleteResponsesAction: async () => null }));
vi.mock("../actions/set-response-tags-action", () => ({ setResponseTagsAction: async () => null }));
vi.mock("../drafts/[did]/_components/DraftRowActions", () => ({ DraftRowActions: () => null }));
vi.mock("../builder/_components/FormDropoffCard", () => ({ FormDropoffCard: () => null }));

const EMAIL = "zz.ux@example.test";
const rowFor = { of: (respondentName: string | null) =>
  ({ id: "r1", reference: "ABCD1234", respondentName, respondentEmail: EMAIL, companyName: null, givenCompanyName: null, status: "New", aiReview: { text: "No review", tone: "grey" }, tags: [], attachments: [], cells: {}, submittedText: "Today", submittedAt: new Date("2026-12-01T02:00:00Z"), progress: 10, lastSavedText: "Today", expiresText: "Soon", expiresOn: "2027-01-01" }) as never };
const BOLD = /<b>([^<]*)<\/b>/;

// The name, else the email, else "Unnamed respondent".
describe("who a response or draft is from", () => {
  it("shows in the responses list", () => {
    expect(renderToStaticMarkup(<FormResponsesTable formId="f" rows={[rowFor.of(null)]} />).match(BOLD)?.[1]).toBe(EMAIL);
    expect(renderToStaticMarkup(<FormResponsesTable formId="f" rows={[rowFor.of("ZZ UX TEST Mei")]} />).match(BOLD)?.[1]).toBe("ZZ UX TEST Mei");
  });

  it("shows in the saved drafts list, and sorts by what is shown", () => {
    const html = renderToStaticMarkup(<FormDraftsTable formId="f" rows={[rowFor.of("ZZ UX TEST Mei")]} canExtend={false} canDelete={false} sort={{ current: undefined, baseHref: "/x", presorted: true }} />);
    expect(html.match(BOLD)?.[1]).toBe("ZZ UX TEST Mei");
    expect(draftSortValue(rowFor.of("ZZ UX TEST Mei"), "respondentEmail")).toBe("ZZ UX TEST Mei");
    expect(draftSortValue(rowFor.of(null), "respondentEmail")).toBe(EMAIL);
  });

  it("shows an email that is also the name once", () => {
    const list = renderToStaticMarkup(<FormDraftsTable formId="f" rows={[rowFor.of(EMAIL)]} canExtend={false} canDelete={false} sort={{ current: undefined, baseHref: "/x", presorted: true }} />);
    expect(list.split(">" + EMAIL + "<")).toHaveLength(2);
  });

  it("shows in the builder's recent responses", () => {
    const html = renderToStaticMarkup(<BuilderResponsesPanel formId="f" rows={[rowFor.of(null)]} dropoff={{ views: 0, submitted: 0, drafts: 0, rows: [] }} />);
    expect(html).toContain(EMAIL);
    expect(html).not.toContain("Unnamed respondent");
  });
});
