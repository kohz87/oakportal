import { beforeEach, describe, expect, it, vi } from "vitest";

const items = vi.hoisted(() => ({ list: [] as { focus: ReturnType<typeof vi.fn>; tagName: string }[] }));
vi.mock("./visible-focusables", () => ({ visibleFocusables: () => items.list }));

import { moveMenuFocus } from "./move-menu-focus";

const press = (key: string, at: number, extra: object = {}) => {
  const event = { key, target: items.list[at], defaultPrevented: false, preventDefault: vi.fn(), ...extra };
  moveMenuFocus(event as never, {} as HTMLElement);
  return event;
};
const focused = () => items.list.findIndex((item) => item.focus.mock.calls.length > 0);

beforeEach(() => {
  items.list = [0, 1, 2].map(() => ({ focus: vi.fn(), tagName: "BUTTON" }));
});

describe("moveMenuFocus", () => {
  it.each([["ArrowDown", 0, 1], ["ArrowDown", 2, 0], ["ArrowUp", 0, 2], ["Home", 2, 0], ["End", 0, 2]])("%s from item %i goes to item %i", (key, from, to) => {
    expect(press(key, from).preventDefault).toHaveBeenCalled();
    expect(focused()).toBe(to);
  });

  it("leaves other keys, keys already handled and keys typed into a box alone", () => {
    expect(press("Tab", 0).preventDefault).not.toHaveBeenCalled();
    press("ArrowDown", 0, { defaultPrevented: true });
    items.list[1]!.tagName = "INPUT";
    expect(press("Home", 1).preventDefault).not.toHaveBeenCalled();
    expect(focused()).toBe(-1);
  });
});
