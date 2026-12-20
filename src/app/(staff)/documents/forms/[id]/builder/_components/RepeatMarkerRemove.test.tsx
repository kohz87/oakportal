import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { RepeatMarkerRemove } from "./RepeatMarkerRemove";

vi.mock("../actions/remove-repeat-section-action", () => ({ removeRepeatSectionAction: vi.fn() }));

describe("RepeatMarkerRemove", () => {
  it("offers the remove button and keeps the dialog closed until asked", () => {
    const html = renderToStaticMarkup(<RepeatMarkerRemove formId="form-1" fieldId="dirs" />);
    expect(html).toContain("Remove section");
    expect(html).not.toContain("The start and end markers go.");
  });
});
