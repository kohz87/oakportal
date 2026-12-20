import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ConfirmDialog, MoreMenu } from "@/components/ui";
import { findElements } from "../../../../../../../../tests/helpers/find-elements";
import { duplicateFormFieldAction } from "../actions/duplicate-form-field-action";
import { removeFormFieldAction } from "../actions/remove-form-field-action";
import { FieldRowMenu } from "./FieldRowMenu";

const slots = vi.hoisted(() => ({ values: [] as unknown[], next: 0 }));
vi.mock("react", async (original) => (await import("../../../../../../../../tests/helpers/mock-react-hooks")).mockReactHooks(await original(), slots));
vi.mock("../actions/duplicate-form-field-action", () => ({ duplicateFormFieldAction: vi.fn() }));
vi.mock("../actions/remove-form-field-action", () => ({ removeFormFieldAction: vi.fn() }));

// The menu called as a function over mocked state, to see what a dropped connection leaves behind.
describe("FieldRowMenu when the connection drops", () => {
  const props = { formId: "form_1", fieldId: "field_1", isFirst: false, isLast: false, isRepeatMarker: false, onAddBelow: () => undefined, onMove: () => undefined };
  const draw = () => {
    slots.next = 0;
    return FieldRowMenu(props);
  };
  const itemOf = (label: string) => {
    const menu = findElements(draw(), (element) => element.type === MoreMenu)[0]!;
    const items = (menu.props.children as (close: () => void) => ReactNode)(() => undefined);
    return findElements(items, (element) => element.type === "button" && element.props.children === label)[0]!;
  };

  beforeEach(() => {
    slots.values.length = 0;
    vi.clearAllMocks();
  });

  it("frees the menu and shows a message when Duplicate fails", async () => {
    vi.mocked(duplicateFormFieldAction).mockRejectedValue(new Error("offline"));
    await itemOf("Duplicate").props.onClick();
    expect(itemOf("Duplicate").props.disabled).toBe(false);
    expect(findElements(draw(), (element) => element.props.role === "alert")[0]?.props.children).toContain("connection");
  });

  it("frees the dialog and shows a message when Remove fails", async () => {
    vi.mocked(removeFormFieldAction).mockRejectedValue(new Error("offline"));
    const dialog = () => findElements(draw(), (element) => element.type === ConfirmDialog)[0]!;
    await dialog().props.onConfirm();
    expect(dialog().props.pending).toBe(false);
    expect(dialog().props.error).toContain("connection");
  });
});
