import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ImportReportSection } from "./ImportReportSection";

vi.mock("./PreviewReport", () => ({ PreviewReport: ({ title }: { title: string }) => <p>{title} stub</p> }));

describe("ImportReportSection", () => {
  const section = (view: Record<string, unknown>) => renderToStaticMarkup(<ImportReportSection view={view as never} />);

  it("shows nothing, not an empty Report card, when no report exists", () => {
    const html = section({ status: "UPLOADED", dryRunReport: null, finalReport: null });
    expect(html).toBe("");
  });

  it("shows the preview report once previewed", () => {
    expect(section({ status: "PREVIEWED", dryRunReport: { ok: true }, finalReport: null })).toContain("Preview report stub");
  });

  it("shows the import report once done", () => {
    expect(section({ status: "DONE", dryRunReport: null, finalReport: { ok: true } })).toContain("Import report stub");
  });
});
