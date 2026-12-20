import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const hooks = vi.hoisted(() => ({ slots: [] as unknown[], next: 0, dispatched: [] as unknown[], action: undefined as undefined | (() => Promise<unknown>) }));
const action = vi.hoisted(() => vi.fn());
const router = vi.hoisted(() => ({ refresh: vi.fn() }));

vi.mock("react", async (original) => {
  const { stubReactHooks } = await import("../../../../../tests/helpers/stub-react-hooks");
  const stub = stubReactHooks(await original<typeof import("react")>(), hooks);
  return {
    ...stub,
    useActionState: (fn: () => Promise<unknown>, initial: unknown) => {
      hooks.action = fn;
      return [initial, () => undefined, false];
    },
  };
});
vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("../actions/sync-acra-now-action", () => ({ syncAcraNowAction: action }));

import { SyncNowButton } from "./SyncNowButton";

// Calls the component afresh, as a re-render would; the stubbed effect runs on every call.
function render(running: boolean) {
  hooks.next = 0;
  return SyncNowButton({ running });
}

beforeEach(() => {
  vi.useFakeTimers();
  hooks.slots.length = 0;
  hooks.next = 0;
  router.refresh.mockReset();
  action.mockReset();
});

afterEach(() => vi.useRealTimers());

describe("SyncNowButton refresh while a sync runs", () => {
  it("refreshes the page every few seconds while a sync is running", () => {
    render(true);
    vi.advanceTimersByTime(30_000);
    expect(router.refresh).toHaveBeenCalledTimes(3);
  });

  it("does not refresh while the tab is hidden", () => {
    vi.stubGlobal("document", { hidden: true });
    render(true);
    vi.advanceTimersByTime(60_000);
    expect(router.refresh).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });

  it("does not refresh when nothing is running and no sync was just started", () => {
    render(false);
    vi.advanceTimersByTime(60_000);
    expect(router.refresh).not.toHaveBeenCalled();
  });

  it("keeps refreshing for a short while after a click, then stops once the sync has not shown as running", async () => {
    action.mockResolvedValue({ ok: true });
    render(false);
    await hooks.action!();
    render(false);
    vi.advanceTimersByTime(20_000);
    expect(router.refresh).toHaveBeenCalledTimes(2);
    // The grace is over: the next tick resets it, and the later render registers no more refreshing.
    vi.advanceTimersByTime(20_000);
    const before = router.refresh.mock.calls.length;
    render(false);
    vi.advanceTimersByTime(60_000);
    expect(router.refresh.mock.calls.length).toBe(before);
  });

  it("does not start refreshing when the action is refused", async () => {
    action.mockResolvedValue({ ok: false, error: "An ACRA sync is already running." });
    render(false);
    await hooks.action!();
    // One refresh at once, so the page shows the real state; no polling after it.
    expect(router.refresh).toHaveBeenCalledTimes(1);
    render(false);
    vi.advanceTimersByTime(60_000);
    expect(router.refresh).toHaveBeenCalledTimes(1);
  });
});
