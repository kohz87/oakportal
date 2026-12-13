import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const hooks = vi.hoisted(() => ({ cleanup: undefined as undefined | (() => void) }));
vi.mock("react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react")>()),
  useEffect: (effect: () => (() => void) | undefined) => {
    hooks.cleanup = effect();
  },
}));

describe("useKeepalive", () => {
  const fetchMock = vi.fn(() => Promise.resolve(new Response(null)));
  beforeEach(() => {
    vi.useFakeTimers();
    fetchMock.mockClear();
    vi.stubGlobal("fetch", fetchMock);
  });
  afterEach(() => {
    hooks.cleanup?.();
    hooks.cleanup = undefined;
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("posts to the keepalive route every five minutes", async () => {
    const { useKeepalive } = await import("./use-keepalive");
    useKeepalive("tok", true);
    vi.advanceTimersByTime(5 * 60 * 1000);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith("/s/tok/keepalive", { method: "POST", credentials: "same-origin" });
  });

  it("does nothing when not enabled", async () => {
    const { useKeepalive } = await import("./use-keepalive");
    useKeepalive("tok", false);
    vi.advanceTimersByTime(20 * 60 * 1000);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("stops when the page is left", async () => {
    const { useKeepalive } = await import("./use-keepalive");
    useKeepalive("tok", true);
    hooks.cleanup?.();
    vi.advanceTimersByTime(10 * 60 * 1000);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("ignores a failed post", async () => {
    fetchMock.mockImplementationOnce(() => Promise.reject(new Error("offline")));
    const { useKeepalive } = await import("./use-keepalive");
    useKeepalive("tok", true);
    expect(() => vi.advanceTimersByTime(5 * 60 * 1000)).not.toThrow();
  });
});
