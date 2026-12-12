import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ArchivedPipelineList } from "./ArchivedPipelineList";

vi.mock("../actions/unarchive-pipeline-action", () => ({ unarchivePipelineAction: vi.fn() }));

const pipelines = [
  { id: "p1", name: "Annual compliance (copy)", description: "Yearly returns." },
  { id: "p2", name: "Old onboarding", description: null },
];

describe("ArchivedPipelineList", () => {
  it("marks each archived pipeline with an Archived pill and offers Unarchive", () => {
    const html = renderToStaticMarkup(<ArchivedPipelineList pipelines={pipelines} canUpdate />);
    expect(html.split(">Archived</span>").length - 1).toBe(2);
    expect(html.split("Unarchive").length - 1).toBe(2);
    expect(html).toContain("Yearly returns.");
    expect(html).not.toContain("Tasks already on this pipeline");
  });

  it("keeps the Archived pill but offers no Unarchive without permission", () => {
    const html = renderToStaticMarkup(<ArchivedPipelineList pipelines={pipelines} canUpdate={false} />);
    expect(html.split(">Archived</span>").length - 1).toBe(2);
    expect(html).not.toContain("Unarchive");
  });
});
