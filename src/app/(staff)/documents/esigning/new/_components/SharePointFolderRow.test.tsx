import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { SharePointFolderRow, type SharePointFolderRowProps } from "./SharePointFolderRow";

const base: SharePointFolderRowProps = { name: "ZZ UX TEST Folder", onOpen: () => undefined, disabled: false };

// The row's two parts, read from the element tree: the name button (title) and the Open button (right).
type Parts = { title: ReactElement<{ disabled: boolean; onClick: () => void }>; right: ReactElement<{ disabled: boolean; onClick: () => void }> };
const parts = (props: SharePointFolderRowProps) => SharePointFolderRow(props).props as unknown as Parts;

// A folder in the SharePoint listing: its name is a button, and so is Open; both open it.
describe("SharePointFolderRow", () => {
  it("renders the name as a link-style button and an Open button for that folder", () => {
    const html = renderToStaticMarkup(<SharePointFolderRow {...base} />);
    expect(html).toMatch(/<button[^>]*class="pk-link"[^>]*>ZZ UX TEST Folder<\/button>/);
    expect(html).toContain('aria-label="Open ZZ UX TEST Folder"');
    // Open is the keyboard stop; the name is for the pointer, so a folder is one Tab stop and not two.
    expect(html).toMatch(/<button[^>]*tabindex="-1"[^>]*class="pk-link"|<button[^>]*class="pk-link"[^>]*tabindex="-1"/);
  });

  it("opens the folder once from its name, and the same way from Open", () => {
    const onOpen = vi.fn();
    const { title, right } = parts({ ...base, onOpen });
    title.props.onClick();
    right.props.onClick();
    expect(onOpen).toHaveBeenCalledTimes(2);
  });

  it("disables both the name and Open while busy", () => {
    const { title, right } = parts({ ...base, disabled: true });
    expect(title.props.disabled).toBe(true);
    expect(right.props.disabled).toBe(true);
  });
});
