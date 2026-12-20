import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { FieldDragHandle } from "./FieldDragHandle";

type KeyProps = { key: string; preventDefault: () => void };


describe("FieldDragHandle", () => {
// The grip's key handler, taken from the element it returns (static markup cannot press keys).
const keyHandler = (props: Parameters<typeof FieldDragHandle>[0]) => {
  const element = FieldDragHandle(props);
  return (element.props as { onKeyDown: (event: KeyProps) => void }).onKeyDown;
};
const press = (key: string) => ({ key, preventDefault: vi.fn() });
  it("names the question and the keys in its label", () => {
    const html = renderToStaticMarkup(<FieldDragHandle label="Dormant details" index={1} total={4} disabled={false} onMove={() => undefined} />);
    expect(html).toContain("Move question Dormant details. Drag, or press Up or Down arrow.");
  });

  it("does nothing on ArrowUp at the first question", () => {
    const onMove = vi.fn();
    const event = press("ArrowUp");
    keyHandler({ label: "A", index: 0, total: 3, disabled: false, onMove })(event);
    expect(onMove).not.toHaveBeenCalled();
    expect(event.preventDefault).not.toHaveBeenCalled();
  });

  it("moves one place on ArrowDown and ArrowUp", () => {
    const onMove = vi.fn();
    keyHandler({ label: "A", index: 1, total: 3, disabled: false, onMove })(press("ArrowDown"));
    keyHandler({ label: "A", index: 1, total: 3, disabled: false, onMove })(press("ArrowUp"));
    expect(onMove.mock.calls).toEqual([[1], [-1]]);
  });

  it("is disabled while search is on", () => {
    const html = renderToStaticMarkup(<FieldDragHandle label="A" index={0} total={3} disabled onMove={() => undefined} />);
    expect(html).toMatch(/<button[^>]* disabled=""/);
  });
});
