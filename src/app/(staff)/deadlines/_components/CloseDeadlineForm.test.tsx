import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { CloseDeadlineForm } from "./CloseDeadlineForm";

vi.mock("../actions/close-deadline-action", () => ({ closeDeadlineAction: vi.fn() }));

describe("CloseDeadlineForm button", () => {
  it("reads Save as filed unless told otherwise", () => {
    expect(renderToStaticMarkup(<CloseDeadlineForm deadlineId="d1" />)).toContain(">Save as filed</button>");
  });

  it("reads the label it is given", () => {
    const html = renderToStaticMarkup(<CloseDeadlineForm deadlineId="d1" submitLabel="Confirm filed" />);
    expect(html).toContain(">Confirm filed</button>");
    expect(html).not.toContain("Save as filed");
  });
});
