import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { SsicCombobox } from "./SsicCombobox";

vi.mock("../actions/search-ssic-action", () => ({ searchSsicAction: vi.fn(async () => []) }));

describe("SsicCombobox", () => {
  it("is a combobox named for the form field, holding the stored code", () => {
    const html = renderToStaticMarkup(<SsicCombobox name="primarySsicCode" defaultValue="62011" onChoose={() => {}} />);
    expect(html).toContain('role="combobox"');
    expect(html).toContain('name="primarySsicCode"');
    expect(html).toContain('value="62011"');
    expect(html).toContain('aria-expanded="false"');
  });

  it("marks a box that is invalid", () => {
    const html = renderToStaticMarkup(<SsicCombobox name="primarySsicCode" defaultValue="" invalid onChoose={() => {}} />);
    expect(html).toContain('aria-invalid="true"');
  });

  it("shows no list until the box is open", () => {
    const html = renderToStaticMarkup(<SsicCombobox name="primarySsicCode" defaultValue="" onChoose={() => {}} />);
    expect(html).not.toContain('role="listbox"');
  });
});
