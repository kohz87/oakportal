import { beforeEach, describe, expect, it, vi } from "vitest";
import { FieldWarning } from "@/components/ui";
import { findElements } from "../../../../../../tests/helpers/find-elements";

const slots = vi.hoisted(() => ({ values: [] as unknown[], next: 0 }));
const mocks = vi.hoisted(() => ({ markDialogDirty: vi.fn() }));
// The helper stands in for state and refs, so the box can be called as a function, typed into and called again.
vi.mock("react", async (original) => (await import("../../../../../../tests/helpers/mock-react-hooks")).mockReactHooks(await original(), slots));
vi.mock("@/components/ui/mark-dialog-dirty", () => ({ markDialogDirty: mocks.markDialogDirty }));

import { FileNameBox } from "./FileNameBox";
import { InsertNameMenu } from "./InsertNameMenu";

// The box as the browser holds it: what was focused and where the cursor was put.
const element = { focus: vi.fn(), setSelectionRange: vi.fn() };
let value = "";

beforeEach(() => {
  slots.values.length = 0;
  value = "";
  vi.clearAllMocks();
});

describe("FileNameBox", () => {
  const render = () => {
    slots.next = 0;
    const tree = FileNameBox({
      label: "File name",
      name: "rule:uploadFileNameTemplate",
      value,
      onChange: (next: string) => {
        value = next;
      },
      variables: [{ name: "form_title", description: "The name of the form" }],
      questions: [{ key: "passport", label: "Passport" }],
      known: ["form_title", "passport"],
    });
    const box = findElements(tree, (item) => item.type === "input")[0]!;
    (box.props.ref as { current: unknown }).current = element;
    return tree;
  };
  const box = () => findElements(render(), (item) => item.type === "input")[0]!;
  const insert = (name: string) => findElements(render(), (item) => item.type === InsertNameMenu)[0]!.props.onInsert(name);
  const cursor = (start: number, end: number) => box().props.onSelect({ currentTarget: { selectionStart: start, selectionEnd: end } });
  const warning = () => findElements(render(), (item) => item.type === FieldWarning)[0]!.props.children as string | null;

  it("puts a name at the end when the box was never used", () => {
    value = "Passport copy ";
    insert("passport");
    expect(value).toBe("Passport copy [passport]");
  });

  it("puts a name where the cursor was, and the next one straight after it", () => {
    value = "AB";
    cursor(1, 1);
    insert("passport");
    expect(value).toBe("A[passport]B");
    insert("form_title");
    expect(value).toBe("A[passport][form_title]B");
  });

  it("replaces the selected words", () => {
    value = "Card of NAME";
    cursor(8, 12);
    insert("passport");
    expect(value).toBe("Card of [passport]");
  });

  it("keeps the old text when the whole of it is selected, as it is after Tab into the box", () => {
    value = "[form_title] - ";
    cursor(0, value.length);
    insert("passport");
    expect(value).toBe("[form_title] - [passport]");
  });

  it("leaves no cursor waiting after an insert that changes nothing, so later typing is not moved", () => {
    value = "A [form_title]";
    cursor(2, 14);
    insert("form_title");
    expect(value).toBe("A [form_title]");
    render();
    expect(element.setSelectionRange).toHaveBeenLastCalledWith(14, 14);
    vi.clearAllMocks();
    box().props.onChange({ target: { value: "XA [form_title]" } });
    render();
    expect(element.setSelectionRange).not.toHaveBeenCalled();
  });

  it("gives the cursor back to the box, just after the new name", () => {
    value = "AB";
    cursor(1, 1);
    insert("passport");
    render();
    expect(element.focus).toHaveBeenCalled();
    expect(element.setSelectionRange).toHaveBeenLastCalledWith(11, 11);
  });

  it("counts an insert as a change, so closing the panel asks before throwing it away", () => {
    insert("passport");
    expect(mocks.markDialogDirty).toHaveBeenCalledWith(element);
  });

  it("refuses an insert that would pass 240 characters, and says so", () => {
    value = "a".repeat(235);
    insert("passport");
    expect(value).toBe("a".repeat(235));
    expect(warning()).toContain("240 characters");
    expect(mocks.markDialogDirty).not.toHaveBeenCalled();
    box().props.onChange({ target: { value: "a" } });
    expect(warning()).toBeNull();
  });

  it("drops the length warning once the box holds other text, such as after Reset", () => {
    value = "a".repeat(235);
    insert("passport");
    value = "[nope]";
    expect(warning()).toContain("Not a name we know: [nope]");
  });

  it("flags a name it does not know", () => {
    value = "[nope] [passport]";
    expect(warning()).toBe("Not a name we know: [nope]. It will show as nothing.");
  });

  it("puts the Insert button at the right, so its list stays inside a side panel", () => {
    const row = findElements(render(), (item) => item.props.className === "acts end")[0]!;
    expect(findElements(row, (item) => item.type === InsertNameMenu)).toHaveLength(1);
  });

  it("keeps the Insert button clear of the box above it", () => {
    expect((render() as { props: { className: string } }).props.className).toBe("stack file-name-box");
  });
});
