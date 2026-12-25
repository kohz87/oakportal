import type { ResponseFilter } from "@/server/forms/responses/response-filter";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { SubmissionTableRow } from "../_lib/with-submission-times";
import { FormResponsesTable } from "./FormResponsesTable";

// The dialogs post to server actions, which need the database; they are not used when rendering the table.
vi.mock("../actions/delete-responses-action", () => ({ deleteResponsesAction: async () => null }));
vi.mock("../actions/set-response-tags-action", () => ({ setResponseTagsAction: async () => null }));

const ROW = {
  id: "r1",
  reference: "ABCD1234",
  respondentName: "Mei Ling Tan",
  respondentEmail: null,
  companyName: null,
  givenCompanyName: null,
  status: "New",
  reviewStatus: "new",
  flagged: false,
  aiReview: { text: "No review", tone: "grey" },
  tags: [],
  attachments: [],
  cells: { name: "Mei" },
  askedAs: {},
  submittedText: "Today",
} as unknown as SubmissionTableRow;
const FILTER: ResponseFilter = { status: "all", q: "", tags: [], notTags: [], from: null, to: null };
const COLUMNS = [{ key: "name", label: "Your name", onByDefault: true }];
const headers = (html: string) => [...html.matchAll(/<th[^>]*>(?:<[^>]+>)*([^<]+)/g)].map((match) => match[1]!.trim()).filter((text) => text !== "");

describe("FormResponsesTable", () => {
  it("follows the saved column order, answers before fixed columns included", () => {
    const html = renderToStaticMarkup(<FormResponsesTable formId="f" rows={[ROW]} filter={FILTER} answerColumns={COLUMNS} columnOrder={["name", "__status"]} />);
    const names = headers(html);
    expect(names.indexOf("Your name")).toBeGreaterThan(-1);
    expect(names.indexOf("Your name")).toBeLessThan(names.indexOf("Status"));
  });

  it("has no sort headers, because the list is paged on the server and a sort would cover only one page", () => {
    const html = renderToStaticMarkup(<FormResponsesTable formId="f" rows={[ROW]} filter={FILTER} answerColumns={COLUMNS} />);
    expect(html).not.toContain("aria-sort");
    expect(html).not.toContain("sort=");
  });

  it("shows each response's own AI review status, whatever checks new responses now", () => {
    const reviewed = { ...ROW, id: "r2", aiReview: { text: "Warning resolved", tone: "green" } } as SubmissionTableRow;
    const html = renderToStaticMarkup(<FormResponsesTable formId="f" rows={[ROW, reviewed]} />);
    expect(html).toContain("No review");
    expect(html).toContain("Warning resolved");
    expect(html).not.toContain(">Off<");
  });

  it("names the filter that emptied the list", () => {
    const html = renderToStaticMarkup(<FormResponsesTable formId="f" rows={[]} filter={{ ...FILTER, status: "reviewed" }} total={0} allCount={124} />);
    expect(html).toContain("No responses match the status “Reviewed”");
  });
});

describe("FormResponsesTable answers given under another wording", () => {
  it("says beside the answer what was asked, and says nothing for the others", () => {
    const reworded = { ...ROW, id: "r2", askedAs: { name: "Name of your nominee" } } as SubmissionTableRow;
    const html = renderToStaticMarkup(<FormResponsesTable formId="f" rows={[ROW, reworded]} filter={FILTER} answerColumns={COLUMNS} columnOrder={["name"]} />);
    expect(headers(html)).toContain("Your name");
    expect(html.replace(/<[^>]*>/g, "|").match(/Asked: [^|]*/g)).toEqual(["Asked: Name of your nominee"]);
  });
});
