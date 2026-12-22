import { describe, expect, it, vi } from "vitest";

const moved = vi.hoisted(() => vi.fn());
vi.mock("react", async (original) => ({ ...(await original<typeof import("react")>()), useRef: () => ({ current: null }) }));
vi.mock("./useMenuFocus", () => ({ useMenuFocus: () => undefined }));
vi.mock("./move-menu-focus", () => ({ moveMenuFocus: moved }));

import { MenuPop } from "./MenuPop";

describe("MenuPop keys", () => {
  it("hands a key pressed in the open menu to the arrow, Home and End handling", () => {
    const menu = MenuPop({ label: "Insert", children: null }) as { props: { onKeyDown?: (event: unknown) => void } };
    const event = { key: "ArrowDown", currentTarget: {} };
    menu.props.onKeyDown?.(event);
    expect(moved).toHaveBeenCalledWith(event, event.currentTarget);
  });
});
