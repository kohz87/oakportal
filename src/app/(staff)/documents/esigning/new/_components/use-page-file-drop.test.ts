import { beforeEach, describe, expect, it, vi } from "vitest";
import { usePageFileDrop } from "./use-page-file-drop";

vi.mock("react", async (original) => ({
  ...(await original<typeof import("react")>()),
  useState: (initial: unknown) => [initial, vi.fn()],
  useRef: (value: unknown) => ({ current: value }),
  useEffect: (effect: () => void) => effect(),
}));

describe("usePageFileDrop", () => {
  const listeners = new Map<string, (event: unknown) => void>();
  const file = new File(["%PDF"], "a.pdf", { type: "application/pdf" });
  const drag = (types: string[], handled = false) => ({ dataTransfer: { types, files: [file] }, defaultPrevented: handled, preventDefault: vi.fn() });

  beforeEach(() => {
    listeners.clear();
    vi.stubGlobal("window", {
      addEventListener: (type: string, listener: (event: unknown) => void) => listeners.set(type, listener),
      removeEventListener: () => {},
    });
  });

  it("takes files dropped on the page and stops the browser opening them", () => {
    const onFiles = vi.fn();
    usePageFileDrop({ busy: false, onFiles });
    const event = drag(["Files"]);
    listeners.get("drop")!(event);
    expect(event.preventDefault).toHaveBeenCalled();
    expect(onFiles).toHaveBeenCalledWith([file]);
  });

  it("drops nothing while busy, when another zone took it, or for dragged text", () => {
    const busy = vi.fn();
    usePageFileDrop({ busy: true, onFiles: busy });
    listeners.get("drop")!(drag(["Files"]));
    const free = vi.fn();
    usePageFileDrop({ busy: false, onFiles: free });
    listeners.get("drop")!(drag(["Files"], true));
    listeners.get("drop")!(drag(["text/plain"]));
    expect(busy).not.toHaveBeenCalled();
    expect(free).not.toHaveBeenCalled();
  });
});
