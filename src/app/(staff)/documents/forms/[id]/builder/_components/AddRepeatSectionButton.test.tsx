import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { AddRepeatSectionButton } from "./AddRepeatSectionButton";

vi.mock("../actions/add-repeat-section-action", () => ({ addRepeatSectionAction: vi.fn() }));

describe("AddRepeatSectionButton", () => {
  it("renders the label and posts the form id", () => {
    const html = renderToStaticMarkup(<AddRepeatSectionButton formId="form-1" />);
    expect(html).toContain("Add repeating section");
    expect(html).toContain('name="formId" value="form-1"');
  });
});
