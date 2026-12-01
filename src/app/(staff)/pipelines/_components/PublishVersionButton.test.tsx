import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { PublishVersionButton } from "./PublishVersionButton";

// The server action reaches the database when imported; these tests only draw the button.
vi.mock("../actions/publish-pipeline-action", () => ({ publishPipelineAction: vi.fn() }));

describe("PublishVersionButton", () => {
  it("is off with no stages and says why", () => {
    const html = renderToStaticMarkup(<PublishVersionButton versionId="v1" version={2} stageCount={0} />);
    expect(html).toContain("Publish version 2");
    expect(html).toContain('aria-disabled="true"');
    expect(html).toContain("Add at least one stage before publishing.");
  });

  it("is on when the draft has stages", () => {
    const html = renderToStaticMarkup(<PublishVersionButton versionId="v1" version={2} stageCount={3} />);
    expect(html).not.toContain("aria-disabled");
    expect(html).not.toContain("Add at least one stage");
  });
});
