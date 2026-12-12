import { afterEach, describe, expect, it, vi } from "vitest";

// Replaces useSyncExternalStore so the three snapshot functions can be called directly.
const captured = vi.hoisted(() => ({ args: [] as unknown[] }));
vi.mock("react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react")>()),
  useSyncExternalStore: (...args: unknown[]) => {
    captured.args = args;
    return true;
  },
}));

describe("useOnline", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("assumes online on the server, so the first render never shows an alarm", async () => {
    const { useOnline } = await import("./use-online");
    expect(useOnline()).toBe(true);
    const getServerSnapshot = captured.args[2] as () => boolean;
    expect(getServerSnapshot()).toBe(true);
  });

  it("reads the browser's connection state on the client", async () => {
    const { useOnline } = await import("./use-online");
    useOnline();
    const getSnapshot = captured.args[1] as () => boolean;
    vi.stubGlobal("navigator", { onLine: false });
    expect(getSnapshot()).toBe(false);
    vi.stubGlobal("navigator", { onLine: true });
    expect(getSnapshot()).toBe(true);
  });

  it("subscribes to the online and offline events", async () => {
    const add = vi.fn();
    const remove = vi.fn();
    vi.stubGlobal("window", { addEventListener: add, removeEventListener: remove });
    const { useOnline } = await import("./use-online");
    useOnline();
    const subscribe = captured.args[0] as (onChange: () => void) => () => void;
    const unsubscribe = subscribe(() => undefined);
    expect(add.mock.calls.map((call) => call[0])).toEqual(["online", "offline"]);
    unsubscribe();
    expect(remove.mock.calls.map((call) => call[0])).toEqual(["online", "offline"]);
  });
});
