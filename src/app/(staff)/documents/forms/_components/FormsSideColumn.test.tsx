import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { RecentSubmission } from "@/server/forms/list-recent-submissions";
import { FormsSideColumn } from "./FormsSideColumn";

const recentRow = (n: number, status: RecentSubmission["status"]): RecentSubmission => ({
  id: "r" + n,
  formId: "f1",
  formTitle: "Client onboarding",
  respondentName: "Mei Ling Tan",
  respondentLabel: "Mei Ling Tan",
  submittedAt: new Date("2026-12-01T02:00:00Z"),
  status,
});

describe("FormsSideColumn", () => {
  it("says both side cards cover all forms", () => {
    const html = renderToStaticMarkup(<FormsSideColumn attention={[]} recent={[]} />);
    expect(html.split("Across all forms").length - 1).toBe(2);
    expect(html).toContain("Forms needing attention");
  });

  it("names the reason each form needs attention and links to the right place", () => {
    const html = renderToStaticMarkup(
      <FormsSideColumn
        attention={[
          { id: "f1", title: "Both reasons", flaggedResponses: 3, noQuestions: true },
          { id: "f2", title: "Empty form", flaggedResponses: 0, noQuestions: true },
          { id: "f3", title: "One warning", flaggedResponses: 1, noQuestions: false },
        ]}
        recent={[]}
      />,
    );
    expect(html).toContain("3 responses have an AI warning · Published with no questions");
    expect(html).toContain("1 response has an AI warning");
    expect(html).toContain("/documents/forms/f1?tab=responses&amp;status=flagged");
    expect(html).toContain('href="/documents/forms/f2/builder"');
  });

  it("shows every recent response it is given with its status", () => {
    const rows = Array.from({ length: 8 }, (_unused, n) => recentRow(n, n === 0 ? "Needs follow-up" : "New"));
    const html = renderToStaticMarkup(<FormsSideColumn attention={[]} recent={rows} />);
    expect(html.split("Client onboarding").length - 1).toBe(8);
    expect(html).toContain("Needs follow-up");
  });
});
