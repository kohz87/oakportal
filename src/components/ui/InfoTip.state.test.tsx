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

  beforeEach(() => {
    slots.values.length = 0;
  });

  it("hides after Escape on the focused button, and shows again after focus leaves", () => {
    expect(wrapperClass()).toBe("info-tip");
    button().onKeyDown({ key: "Escape" });
    expect(wrapperClass()).toBe("info-tip dismissed");
    button().onKeyDown({ key: "Enter" });
    expect(wrapperClass()).toBe("info-tip dismissed");
    button().onBlur();
    expect(wrapperClass()).toBe("info-tip");
  });

  it("closes an open tip on Escape, and a click shows it again", () => {
    button().onClick();
    expect(button()["aria-expanded"]).toBe(true);
    button().onKeyDown({ key: "Escape" });
    expect(button()["aria-expanded"]).toBe(false);
    button().onClick();
    expect(wrapperClass()).toBe("info-tip");
    expect(button()["aria-expanded"]).toBe(true);
  });
});
