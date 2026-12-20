import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { SegmentedControl } from "@/components/ui";
import { findElements } from "../../../../../../../../tests/helpers/find-elements";
import { findElement } from "../../../../../../../../tests/helpers/find-element";
import { newOptionDraft } from "../_lib/new-option-draft";
import type { OptionDraft } from "../_lib/option-draft";
import { FieldOptionChildren } from "./FieldOptionChildren";

describe("FieldOptionChildren", () => {
  function parent(children: OptionDraft[]): OptionDraft {
    return { ...newOptionDraft("Parent"), origin: 0, children };
  }

  function html(row: OptionDraft): string {
    return renderToStaticMarkup(<FieldOptionChildren row={row} onChange={() => {}} />);
  }

  it("switches the mode", () => {
    const onChange = vi.fn();
    const tree = FieldOptionChildren({ row: { ...parent([]), childSelectionMode: "multiple" }, onChange });
    const control = findElement<{ value: string; onChange: (value: string) => void }>(tree, SegmentedControl);
    expect(control?.props.value).toBe("multiple");
    control?.props.onChange("single");
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ childSelectionMode: "single" }));
    control?.props.onChange("multiple");
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ childSelectionMode: "multiple" }));
  });

  it("adds and removes a child", () => {
    const markup = html(parent([{ ...newOptionDraft("Child one"), origin: 0 }]));
    expect(markup).toContain('value="Child one"');
    expect(markup).toContain('aria-label="Remove nested choice 1"');
    expect(markup).toContain("Add nested choice");
  });

  it("a child has no nested button", () => {
    // Only the parent offers "Add nested choice"; a child row has no button of its own for nesting.
    const markup = html(parent([{ ...newOptionDraft("Child"), origin: 0 }]));
    expect(markup.split("Add nested choice").length - 1).toBe(1);
  });

  it("Other box on a child", () => {
    expect(html(parent([{ ...newOptionDraft("Child"), origin: 0, allowTextInput: true }]))).toContain("Other box");
  });

  it('in "pick one" switching a start pick or an always-ticked choice on switches it off on the other choices', () => {
    const onChange = vi.fn();
    const kids = [{ ...newOptionDraft("One"), origin: 0, defaultSelected: true, requiredSelected: true }, { ...newOptionDraft("Two"), origin: 1 }];
    const tree = FieldOptionChildren({ row: { ...parent(kids), childSelectionMode: "single" }, onChange });
    const pills = (label: string) => findElements(tree, (el) => el.props.label === label);
    pills("Always ticked")[1]!.props.onChange(true);
    expect(onChange.mock.calls[0]![0].children.map((c: OptionDraft) => c.requiredSelected)).toEqual([false, true]);
    pills("Selected to start")[1]!.props.onChange(true);
    expect(onChange.mock.calls[1]![0].children.map((c: OptionDraft) => c.defaultSelected)).toEqual([false, true]);
  });

  it('in "pick several" the other choices keep their flags', () => {
    const onChange = vi.fn();
    const kids = [{ ...newOptionDraft("One"), origin: 0, requiredSelected: true }, { ...newOptionDraft("Two"), origin: 1 }];
    const tree = FieldOptionChildren({ row: parent(kids), onChange });
    findElements(tree, (el) => el.props.label === "Always ticked")[1]!.props.onChange(true);
    expect(onChange.mock.calls[0]![0].children.map((c: OptionDraft) => c.requiredSelected)).toEqual([true, true]);
  });
});
