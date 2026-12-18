import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { Button } from "@/components/ui";
import { findElements } from "../../../../../../../tests/helpers/find-elements";
import { SharePointFileRow, type SharePointFileRowProps } from "./SharePointFileRow";

const base: SharePointFileRowProps = {
  name: "ZZ UX TEST consent.pdf",
  subtitle: "0a. ZZ Checks",
  added: false,
  disabled: false,
  previewHref: "/documents/esigning/new/sharepoint-file?itemId=item-1",
  onAdd: () => undefined,
};

// A file in the SharePoint tab works like a file in the Document vault tab: a preview, then Add (or Added once it is in the envelope).
describe("SharePointFileRow", () => {
  it("offers Add and a preview, with no tick box and no Pick", () => {
    const html = renderToStaticMarkup(<SharePointFileRow {...base} />);
    expect(html).toContain(">Add<");
    expect(html).not.toContain('type="checkbox"');
    expect(html).not.toContain("Pick");
    expect(html).toContain('aria-label="Preview ZZ UX TEST consent.pdf in a new tab"');
  });

  it("shows Added, disabled, once the file is in the envelope", () => {
    const html = renderToStaticMarkup(<SharePointFileRow {...base} added />);
    expect(html).toContain(">Added<");
    expect(html).not.toContain(">Add<");
    expect(html).toMatch(/<button[^>]*disabled[^>]*>(<[^>]+>)*Added/);
  });

  it("calls onAdd once when Add is pressed, and Add is disabled while busy", () => {
    const onAdd = vi.fn();
    const buttons = findElements(SharePointFileRow({ ...base, onAdd }).props.right, (el) => el.type === Button);
    const add = buttons.find((el) => el.props.children === "Add");
    expect(add).toBeDefined();
    add!.props.onClick();
    expect(onAdd).toHaveBeenCalledTimes(1);
    const busy = findElements(SharePointFileRow({ ...base, disabled: true }).props.right, (el) => el.type === Button);
    expect(busy.find((el) => el.props.children === "Add")?.props.disabled).toBe(true);
  });
});
