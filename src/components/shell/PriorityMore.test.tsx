import { beforeEach, describe, expect, it, vi } from "vitest";
import { findElements } from "../../../tests/helpers/find-elements";
import { PriorityMore } from "./PriorityMore";

const slots = vi.hoisted(() => ({ values: [] as unknown[], next: 0 }));
vi.mock("react", async (original) => (await import("../../../tests/helpers/mock-react-hooks")).mockReactHooks(await original(), slots));
vi.mock("./useDismiss", () => ({ useDismiss: () => undefined }));

describe("PriorityMore", () => {
  const draw = () => {
    slots.next = 0;
    return PriorityMore({ buttonClass: "tab", needed: true, children: "ZZ UX TEST" });
  };
  const menu = () => findElements(draw(), (element) => element.props.role === "menu")[0];
  beforeEach(() => void (slots.values.length = 0));

  // Regression: React closed the menu before the key reached the document, so a drawer around it took the same Escape and closed too.
  it("closes on Escape without letting the key reach a drawer around it", () => {
    findElements(draw(), (element) => element.type === "button")[0]!.props.onClick();
    const stopPropagation = vi.fn();
    menu()!.props.onKeyDown({ key: "Escape", preventDefault: () => {}, nativeEvent: { stopPropagation } });
    expect(stopPropagation).toHaveBeenCalledOnce();
    expect(menu()).toBeUndefined();
  });
});
