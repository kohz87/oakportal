import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { FieldRowMenu, type FieldRowMenuProps } from "./FieldRowMenu";

vi.mock("@/components/ui", async (original) => ({
  ...(await original<typeof import("@/components/ui")>()),
  // Forces the menu open: its items are the children, so they render without a click.
  MoreMenu: (props: { children: (close: () => void) => unknown }) => props.children(() => undefined),
}));
vi.mock("../actions/duplicate-form-field-action", () => ({ duplicateFormFieldAction: vi.fn() }));
vi.mock("../actions/remove-form-field-action", () => ({ removeFormFieldAction: vi.fn() }));


describe("FieldRowMenu", () => {
const base: FieldRowMenuProps = { formId: "form_1", fieldId: "field_1", isFirst: false, isLast: false, isRepeatMarker: false, onAddBelow: () => undefined, onMove: () => undefined };
const html = (props: Partial<FieldRowMenuProps> = {}) => renderToStaticMarkup(<FieldRowMenu {...base} {...props} />);
// The whole opening tag of the menu item with this label, so its disabled attribute can be read.
const itemTag = (markup: string, label: string) => markup.match(new RegExp("<button[^>]*>" + label + "</button>"))?.[0] ?? "";
  it("offers the five items for a question", () => {
    const out = html();
    for (const label of ["Duplicate", "Add question below", "Move up", "Move down", "Remove"]) expect(out).toContain(">" + label + "</button>");
  });

  it("disables Move up on the first question and Move down on the last", () => {
    expect(itemTag(html({ isFirst: true }), "Move up")).toContain("disabled");
    expect(itemTag(html({ isFirst: true }), "Move down")).not.toContain("disabled");
    expect(itemTag(html({ isLast: true }), "Move down")).toContain("disabled");
    expect(itemTag(html({ isLast: true }), "Move up")).not.toContain("disabled");
  });

  it("hides Duplicate and Remove for a repeat marker", () => {
    const out = html({ isRepeatMarker: true });
    expect(out).not.toContain(">Duplicate</button>");
    expect(out).not.toContain(">Remove</button>");
    expect(out).toContain(">Move up</button>");
    expect(out).toContain(">Add question below</button>");
  });
});
