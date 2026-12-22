import { beforeEach, describe, expect, it, vi } from "vitest";

// No browser here: the effect runs at once, and the tab's storage is a small stand-in.
vi.mock("react", async (load) => ({ ...(await load<typeof import("react")>()), useEffect: (run: () => void) => run() }));

import { ClearNameChecks } from "./ClearNameChecks";
import { nameCheckMemoryPrefix } from "./name-check-memory-prefix";

const stored = new Map<string, string>();
beforeEach(() => {
  stored.clear();
  vi.stubGlobal("sessionStorage", {
    get length() {
      return stored.size;
    },
    key: (at: number) => [...stored.keys()][at] ?? null,
    removeItem: (key: string) => stored.delete(key),
  });
});

describe("ClearNameChecks", () => {
  it("removes every remembered name of this form and nothing else", () => {
    const mine = nameCheckMemoryPrefix("/f/pub-made-up-1/name-check");
    stored.set(mine + "first", "{}");
    stored.set(mine + "second", "{}");
    stored.set(nameCheckMemoryPrefix("/f/pub-made-up-2/name-check") + "first", "{}");
    stored.set("pubform-submitted:x", "1");
    ClearNameChecks({ publicId: "pub-made-up-1" });
    expect([...stored.keys()]).toEqual([nameCheckMemoryPrefix("/f/pub-made-up-2/name-check") + "first", "pubform-submitted:x"]);
  });

  it("builds the address as the form page does, with the id encoded", () => {
    stored.set(nameCheckMemoryPrefix("/f/pub%20made%20up/name-check") + "first", "{}");
    ClearNameChecks({ publicId: "pub made up" });
    expect(stored.size).toBe(0);
  });

  it("does nothing when storage is switched off", () => {
    vi.stubGlobal("sessionStorage", undefined);
    expect(() => ClearNameChecks({ publicId: "pub-made-up-1" })).not.toThrow();
  });
});
