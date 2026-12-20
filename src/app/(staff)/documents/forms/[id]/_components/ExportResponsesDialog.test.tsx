import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { ResponseFilter } from "@/server/forms/responses/response-filter";
import { ExportResponsesDialog } from "./ExportResponsesDialog";

const FILTER: ResponseFilter = { status: "reviewed", q: "", tags: ["VIP"], notTags: [], from: "2026-12-01", to: null };
const render = (props: { initialScope?: "all" | "filtered" | "selected"; ids?: string[]; total?: number; allCount?: number }) =>
  renderToStaticMarkup(
    <ExportResponsesDialog formId="form1" filter={FILTER} ids={props.ids ?? []} total={props.total ?? 3} allCount={props.allCount ?? 124} open onClose={() => undefined} initialScope={props.initialScope} />,
  );

describe("ExportResponsesDialog", () => {
  it("counts All as the whole form and Current filters as what the filters match", () => {
    const html = render({});
    expect(html).toContain("All 124 responses");
    expect(html).toContain("Current filters (3)");
    // "All" ignores the page's filters in the link.
    const href = /href="([^"]*responses\/export[^"]*)"/.exec(html)?.[1] ?? "";
    expect(href).toContain("scope=all");
    expect(href).not.toContain("status=");
    expect(href).not.toContain("tag=VIP");
    expect(href).not.toContain("from=");
  });

  it("uses the app's own classes, not ones that have no style", () => {
    const html = render({});
    expect(html).toContain("check-row");
    expect(html).toContain('class="input"');
    expect(html).toContain('<fieldset class="fs">');
    expect(html).not.toContain('class="check"');
    expect(html).not.toContain('class="muted"');
  });

  it("hides dates, tags and drafts for a selection, which ignores them", () => {
    const html = render({ initialScope: "selected", ids: ["a", "b"] });
    expect(html).toContain("Only the ticked responses are exported.");
    expect(html).not.toContain("Include saved drafts");
    expect(html).not.toContain("Only with these tags");
    expect(html).not.toContain("From");
  });

  it("says when an export will be cut at its limit", () => {
    expect(render({ allCount: 6000 })).toContain("An export holds at most 5,000 responses");
    expect(render({ allCount: 10 })).not.toContain("An export holds at most");
  });
});
