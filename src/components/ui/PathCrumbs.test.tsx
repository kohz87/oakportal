import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { findElements } from "../../../tests/helpers/find-elements";
import { PathCrumbs } from "./PathCrumbs";

const three = [
  { id: "a", name: "ZZ Shared – Documents" },
  { id: "b", name: "0. ZZ Client Files" },
  { id: "c", name: "ZZ UX TEST Pte. Ltd." },
];
const five = [
  { id: "a", name: "ZZ Shared – Documents" },
  { id: "b", name: "0. ZZ Client Files" },
  { id: "c", name: "ZZ UX TEST Pte. Ltd." },
  { id: "d", name: "0a. ZZ Checks" },
  { id: "e", name: "Scans" },
];

// A folder path: every crumb but the last is a button, the last is the current place, and a long path folds its middle into a menu.
describe("PathCrumbs", () => {
  it("shows the earlier folders as buttons and the last one as the current place", () => {
    const html = renderToStaticMarkup(<PathCrumbs crumbs={three} onJump={() => undefined} />);
    expect(html.match(/class="pk-crumb"/g)).toHaveLength(2);
    expect(html).toContain('aria-current="page"');
    expect(html).not.toContain("pk-more");
  });

  it("folds the middle of a long path into a menu", () => {
    const html = renderToStaticMarkup(<PathCrumbs crumbs={five} onJump={() => undefined} />);
    expect(html.match(/class="pk-mid"/g)).toHaveLength(2);
    expect(html).toContain("pk-more");
    expect(html).toContain('aria-label="Show hidden folders"');
  });

  it("calls onJump with the ID and position of the crumb chosen", () => {
    const onJump = vi.fn();
    const button = findElements(PathCrumbs({ crumbs: three, onJump }), (el) => el.type === "button" && el.props.className === "pk-crumb")[1];
    button.props.onClick();
    expect(onJump).toHaveBeenCalledWith("b", 1);
  });

  it("shows plain crumbs as text, not as buttons, and never folds them", () => {
    const plain = [
      { id: "root", name: "ZZ Shared – Documents", plain: true },
      { id: "x", name: "Clients", plain: true },
      { id: "y", name: "ZZ UX TEST Pte. Ltd.", plain: true },
      { id: "z", name: "0a. ZZ Checks" },
    ];
    const html = renderToStaticMarkup(<PathCrumbs crumbs={plain} onJump={() => undefined} />);
    expect(html.split('class="pk-crumb"')).toHaveLength(1);
    expect(html.split('class="pk-plain"')).toHaveLength(4);
    expect(html).not.toContain("pk-mid");
  });

  it("renders nothing for an empty path", () => {
    expect(renderToStaticMarkup(<PathCrumbs crumbs={[]} onJump={() => undefined} />)).toBe("");
  });

  it("puts the menu where the first folded folder was, after any plain ones", () => {
    const html = renderToStaticMarkup(
      <PathCrumbs
        crumbs={[{ id: "root", name: "ZZ Library", plain: true }, { id: "ops", name: "ZZ Operations", plain: true }, { id: "c", name: "ZZ Clients" }, { id: "k", name: "ZZ Kopi" }, { id: "y", name: "ZZ Year" }, { id: "z", name: "ZZ Now" }]}
        onJump={() => undefined}
      />,
    );
    expect(html.indexOf("ZZ Operations")).toBeLessThan(html.indexOf("Show hidden folders"));
    expect(html.indexOf("Show hidden folders")).toBeLessThan(html.indexOf("ZZ Clients"));
  });

  it("turns the folded folders off too while the path is disabled", () => {
    const menu = findElements(PathCrumbs({ crumbs: five, onJump: () => undefined, disabled: true }), (el) => el.props.label === "Show hidden folders")[0]!;
    const items = findElements(menu.props.children(() => undefined), (el) => el.type === "button");
    expect(items.length).toBe(2);
    expect(items.every((item) => item.props.disabled)).toBe(true);
  });
});
