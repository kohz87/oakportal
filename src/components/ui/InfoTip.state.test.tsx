import { beforeEach, describe, expect, it, vi } from "vitest";
import { findElements } from "../../../tests/helpers/find-elements";
import { InfoTip } from "./InfoTip";

vi.mock("@/components/shell/useDismiss", () => ({ useDismiss: () => undefined }));
const slots = vi.hoisted(() => ({ values: [] as unknown[], next: 0 }));
vi.mock("react", async (original) => {
  const react = await original<typeof import("react")>();
  const { mockReactHooks } = await import("../../../tests/helpers/mock-react-hooks");
  return { ...mockReactHooks(react, slots), useCallback: (fn: unknown) => fn, useId: () => "tip-id" };
});

// The Escape rule: the tip hides and stays hidden while the button keeps focus, and shows again once focus has left and returned.
describe("InfoTip Escape", () => {
  const render = () => {
    slots.next = 0;
    return InfoTip({ label: "About ZZ UX TEST things", children: "ZZ UX TEST explanation" });
  };
  const wrapperClass = () => (render().props as { className: string }).className;
  const button = () => findElements(render(), (element) => element.props["aria-label"] === "About ZZ UX TEST things")[0]!.props;

  const stopPropagation = vi.fn();
  const escape = (focusShown: boolean) => ({ key: "Escape", currentTarget: { matches: () => focusShown }, nativeEvent: { stopPropagation } });

  beforeEach(() => {
    slots.values.length = 0;
    stopPropagation.mockClear();
  });

  // Regression: the tip was hidden before the key reached the drawer around it, so one press closed both.
  it("keeps Escape from the drawer while a tip shows, and lets it through when none does", () => {
    button().onClick();
    button().onKeyDown(escape(false));
    expect(stopPropagation).toHaveBeenCalledTimes(1);
    button().onKeyDown(escape(true));
    expect(stopPropagation).toHaveBeenCalledTimes(1);
    button().onBlur();
    button().onKeyDown(escape(true));
    expect(stopPropagation).toHaveBeenCalledTimes(2);
    button().onBlur();
    button().onKeyDown(escape(false));
    expect(stopPropagation).toHaveBeenCalledTimes(2);
  });

  it("hides after Escape on the focused button, and shows again after focus leaves", () => {
    expect(wrapperClass()).toBe("info-tip");
    button().onKeyDown(escape(true));
    expect(wrapperClass()).toBe("info-tip dismissed");
    button().onKeyDown({ key: "Enter" });
    expect(wrapperClass()).toBe("info-tip dismissed");
    button().onBlur();
    expect(wrapperClass()).toBe("info-tip");
  });

  it("closes an open tip on Escape, and a click shows it again", () => {
    button().onClick();
    expect(button()["aria-expanded"]).toBe(true);
    button().onKeyDown(escape(false));
    expect(button()["aria-expanded"]).toBe(false);
    button().onClick();
    expect(wrapperClass()).toBe("info-tip");
    expect(button()["aria-expanded"]).toBe(true);
  });
});
