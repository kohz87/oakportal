import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const hooks = vi.hoisted(() => ({ state: { ok: false } as { ok: boolean; error?: string }, pending: false, action: undefined as undefined | (() => Promise<unknown>) }));
const action = vi.hoisted(() => vi.fn());
const router = vi.hoisted(() => ({ refresh: vi.fn() }));

vi.mock("react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react")>()),
  useActionState: (fn: () => Promise<unknown>) => {
    hooks.action = fn;
    return [hooks.state, () => undefined, hooks.pending];
  },
}));
vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("../actions/sync-acra-now-action", () => ({ syncAcraNowAction: action }));

import { SyncNowButton } from "./SyncNowButton";

beforeEach(() => {
  hooks.state = { ok: false };
  hooks.pending = false;
  vi.resetAllMocks();
});

describe("SyncNowButton", () => {
  it("is an enabled Sync now button with no message at first", () => {
    const html = renderToStaticMarkup(<SyncNowButton running={false} />);
    expect(html).toContain("Sync now");
    expect(html).not.toContain("disabled");
    expect(html).not.toContain("role=");
  });

  it("calls the server action when the form runs", async () => {
    action.mockResolvedValue({ ok: true });
    renderToStaticMarkup(<SyncNowButton running={false} />);
    await hooks.action!();
    expect(action).toHaveBeenCalledTimes(1);
  });

  // Regression: a refused click left the page as it was, with the button enabled beside the error.
  it("refreshes the page when the click is refused, and not when it starts a sync", async () => {
    renderToStaticMarkup(<SyncNowButton running={false} />);
    action.mockResolvedValue({ ok: false, error: "An ACRA sync is already running." });
    await hooks.action!();
    expect(router.refresh).toHaveBeenCalledTimes(1);
    action.mockResolvedValue({ ok: true });
    await hooks.action!();
    expect(router.refresh).toHaveBeenCalledTimes(1);
  });

  it("says a sync is running and that the page updates, and disables the button, while one runs", () => {
    const html = renderToStaticMarkup(<SyncNowButton running />);
    expect(html).toContain("this page updates while it runs");
    expect(html).toContain("disabled");
  });

  it("shows the refusal reason", () => {
    hooks.state = { ok: false, error: "An ACRA sync is already running." };
    const html = renderToStaticMarkup(<SyncNowButton running={false} />);
    expect(html).toContain("An ACRA sync is already running.");
    expect(html).toContain('role="alert"');
  });

  it("is disabled while the request is pending", () => {
    hooks.pending = true;
    expect(renderToStaticMarkup(<SyncNowButton running={false} />)).toContain("disabled");
  });
});
