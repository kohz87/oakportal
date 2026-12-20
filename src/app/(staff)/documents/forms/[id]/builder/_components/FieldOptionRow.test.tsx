import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { findElements } from "../../../../../../../../tests/helpers/find-elements";
import { newOptionDraft } from "../_lib/new-option-draft";
import type { OptionDraft } from "../_lib/option-draft";
import { DRAG_TYPE, FieldOptionRow } from "./FieldOptionRow";

const state = vi.hoisted(() => ({ slots: { values: [] as unknown[], next: 0 } }));
vi.mock("react", async (original) => (await import("../../../../../../../../tests/helpers/mock-react-hooks")).mockReactHooks(await original(), state.slots));

describe("FieldOptionRow", () => {
  function draft(over: Partial<OptionDraft> = {}): OptionDraft {
    return { ...newOptionDraft("Made up choice"), origin: 0, ...over };
  }

  function html(row: OptionDraft, index = 0, count = 3, multiple = true): string {
    return renderToStaticMarkup(
      <FieldOptionRow row={row} index={index} count={count} isChoiceMultiple={multiple} onChange={() => {}} onMove={() => {}} onRemove={() => {}} onPasteLines={() => {}} />,
    );
  }

  beforeEach(() => {
    state.slots.values.length = 0;
  });

  it("typing a label calls onChange", () => {
    const onChange = vi.fn();
    state.slots.next = 0;
    const row = draft();
    const tree = FieldOptionRow({ row, index: 0, count: 3, isChoiceMultiple: true, onChange, onMove: () => {}, onRemove: () => {}, onPasteLines: () => {} });
    const [input] = findElements(tree, (el) => el.props["aria-label"] === "Choice 1 label");
    input!.props.onChange({ target: { value: "ZZ UX TEST renamed" } });
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ label: "ZZ UX TEST renamed", rowId: row.rowId }));
  });

  it("Other box toggle shows its label box", () => {
    expect(html(draft({ allowTextInput: true, textInputLabel: "Tell us" }))).toContain('value="Tell us"');
    expect(html(draft())).not.toContain("Other box label");
  });

  it("Always ticked is hidden for single choice", () => {
    expect(html(draft(), 0, 3, false)).not.toContain("Always ticked");
    expect(html(draft(), 0, 3, true)).toContain("Always ticked");
  });

  it("move buttons disabled at the ends", () => {
    const first = html(draft(), 0, 3);
    expect(first).toMatch(/aria-label="Move choice 1 up"[^>]*disabled|disabled[^>]*aria-label="Move choice 1 up"/);
    const last = html(draft(), 2, 3);
    expect(last).toMatch(/aria-label="Move choice 3 down"[^>]*disabled|disabled[^>]*aria-label="Move choice 3 down"/);
  });

  it("shows the kept-rule note", () => {
    expect(html(draft({ hasRule: true }))).toContain("Has its own show rule (kept)");
  });

  it("drag start sets the drag type", () => {
    expect(DRAG_TYPE).toBe("text/x-oak-option");
    expect(html(draft())).toContain('draggable="true"');
  });

  it("dropping row 1 on row 3 moves it there, and only the handle starts a drag", () => {
    const onMove = vi.fn();
    state.slots.next = 0;
    const tree = FieldOptionRow({ row: draft(), index: 2, count: 3, isChoiceMultiple: true, onChange: () => {}, onMove, onRemove: () => {}, onPasteLines: () => {} });
    const [rowElement] = findElements(tree, (el) => el.props["data-row-id"] !== undefined);
    expect(rowElement!.props.draggable).toBeUndefined();
    const [handle] = findElements(tree, (el) => el.props["aria-label"] === "Drag choice 3");
    expect(handle!.props.draggable).toBe(true);
    const dataTransfer = { types: [DRAG_TYPE], getData: () => "0" };
    const event = { dataTransfer, preventDefault: vi.fn() };
    rowElement!.props.onDragOver(event);
    expect(event.preventDefault).toHaveBeenCalled();
    rowElement!.props.onDrop(event);
    expect(onMove).toHaveBeenCalledWith(0, 2);
  });

  it("a drop of something else is ignored", () => {
    const onMove = vi.fn();
    state.slots.next = 0;
    const tree = FieldOptionRow({ row: draft(), index: 2, count: 3, isChoiceMultiple: true, onChange: () => {}, onMove, onRemove: () => {}, onPasteLines: () => {} });
    const [rowElement] = findElements(tree, (el) => el.props["data-row-id"] !== undefined);
    rowElement!.props.onDrop({ dataTransfer: { types: [], getData: () => "" }, preventDefault: () => {} });
    expect(onMove).not.toHaveBeenCalled();
  });

  it("a dropdown row offers no Other box", () => {
    const markup = renderToStaticMarkup(
      <FieldOptionRow row={draft({ allowTextInput: true })} index={0} count={1} isChoiceMultiple={false} isDropdown onChange={() => {}} onMove={() => {}} onRemove={() => {}} onPasteLines={() => {}} />,
    );
    expect(markup).not.toContain("Other box");
    expect(html(draft(), 0, 1, false)).toContain("Other box");
  });

  it("switching a start pick on asks to switch the others off on a single choice only", () => {
    const onChange = vi.fn();
    state.slots.next = 0;
    const tree = FieldOptionRow({ row: draft(), index: 0, count: 3, isChoiceMultiple: false, onChange, onMove: () => {}, onRemove: () => {}, onPasteLines: () => {} });
    const [pill] = findElements(tree, (el) => el.props.label === "Selected to start");
    pill!.props.onChange(true);
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ defaultSelected: true }), true);
  });

  it("every control has an accessible name that includes the row number", () => {
    const markup = html(draft(), 1, 3);
    expect(markup).toContain('aria-label="Choice 2 label"');
    expect(markup).toContain('aria-label="Move choice 2 up"');
    expect(markup).toContain('aria-label="Remove choice 2"');
  });
});
