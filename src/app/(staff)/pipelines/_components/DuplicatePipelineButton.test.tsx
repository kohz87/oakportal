import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { DuplicatePipelineButton } from "./DuplicatePipelineButton";

// The server action reaches the database when imported; these tests only draw the button.
vi.mock("../actions/duplicate-pipeline-action", () => ({ duplicatePipelineAction: vi.fn() }));

describe("DuplicatePipelineButton", () => {
  it("names its pipeline on the page-head button", () => {
    const html = renderToStaticMarkup(<DuplicatePipelineButton pipelineId="p1" name="Annual filing" />);
    expect(html).toContain("Duplicate &quot;Annual filing&quot;");
  });

  it("is a plain Duplicate row in the card menu", () => {
    const html = renderToStaticMarkup(<DuplicatePipelineButton pipelineId="p1" name="Annual filing" inMenu />);
    expect(html).toContain(">Duplicate<");
  });
});
