import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const hooks = vi.hoisted(() => ({
  slots: [] as unknown[],
  next: 0,
  dispatched: [] as unknown[],
  action: undefined as undefined | (() => Promise<unknown>),
  state: { ok: false } as { ok: boolean; error?: string },
  pending: false,
}));
const action = vi.hoisted(() => vi.fn());
const router = vi.hoisted(() => ({ refresh: vi.fn() }));

vi.mock("react", async (original) => {
  const { stubReactHooks } = await import("../../../../../tests/helpers/stub-react-hooks");
  const stub = stubReactHooks(await original<typeof import("react")>(), hooks);
  return {
    ...stub,
    useActionState: (fn: () => Promise<unknown>) => {
      hooks.action = fn;
      return [hooks.state, () => undefined, hooks.pending];
    },
  };
});
vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("../actions/accept-smaller-acra-register-action", () => ({ acceptSmallerAcraRegisterAction: action }));

import { AcceptSmallerRegisterButton } from "./AcceptSmallerRegisterButton";

const REFUSAL = '[{"dataset":"D","previous":40,"kept":3}]';

// Calls the component afresh, as a re-render would; the stubbed effect runs on every call.
function render() {
  hooks.next = 0;
  return AcceptSmallerRegisterButton({ refusal: REFUSAL });
}

beforeEach(() => {
  vi.useFakeTimers();
  hooks.slots.length = 0;
  hooks.next = 0;
  hooks.state = { ok: false };
  hooks.pending = false;
  router.refresh.mockReset();
  action.mockReset();
});

afterEach(() => vi.useRealTimers());

describe("AcceptSmallerRegisterButton", () => {
  it("sends the refusal the page showed to the action", async () => {
    action.mockResolvedValue({ ok: true });
    render();
    await hooks.action!();
    expect(action).toHaveBeenCalledWith(REFUSAL);
  });

  // Regression: the page was refreshed once, at once, before the sync took the lock, and then nothing showed that it had started.
  it("says the sync has started and keeps refreshing the page for a while after an accepted click", async () => {
    action.mockResolvedValue({ ok: true });
    expect(JSON.stringify(render())).not.toContain("The sync has started");
    await hooks.action!();
    expect(router.refresh).not.toHaveBeenCalled();
    expect(JSON.stringify(render())).toContain("The sync has started");
    vi.advanceTimersByTime(20_000);
    expect(router.refresh).toHaveBeenCalledTimes(2);
  });

  it("refreshes the page once, and does not poll, when accepting is refused", async () => {
    action.mockResolvedValue({ ok: false, error: "An ACRA sync is already running." });
    render();
    await hooks.action!();
    expect(router.refresh).toHaveBeenCalledTimes(1);
    render();
    vi.advanceTimersByTime(60_000);
    expect(router.refresh).toHaveBeenCalledTimes(1);
  });
});

describe("AcceptSmallerRegisterButton markup", () => {
  it("is an enabled button with no message at first", () => {
    vi.useRealTimers();
    const html = renderToStaticMarkup(<AcceptSmallerRegisterButton refusal={REFUSAL} />);
    expect(html).toContain("Accept the smaller register");
    expect(html).not.toContain("disabled");
    expect(html).not.toContain("role=");
  });

  it("shows the reason accepting was refused", () => {
    vi.useRealTimers();
    hooks.state = { ok: false, error: "An ACRA sync is already running." };
    const html = renderToStaticMarkup(<AcceptSmallerRegisterButton refusal={REFUSAL} />);
    expect(html).toContain('role="alert"');
    expect(html).toContain("An ACRA sync is already running.");
  });

  it("is disabled while the click is being handled", () => {
    vi.useRealTimers();
    hooks.pending = true;
    expect(renderToStaticMarkup(<AcceptSmallerRegisterButton refusal={REFUSAL} />)).toContain("disabled");
  });
});
