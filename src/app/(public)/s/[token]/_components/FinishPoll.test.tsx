import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { FinishPoll } from "./FinishPoll";

const hooks = vi.hoisted(() => ({ slots: [] as unknown[], next: 0 }));
const refresh = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
vi.mock("react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react")>()),
  useRef: (initial: unknown) => {
    const index = hooks.next++;
    if (!(index in hooks.slots)) hooks.slots[index] = { current: initial };
    return hooks.slots[index];
  },
  useEffect: (effect: () => unknown) => void effect(),
}));

// Each test mounts the poll once; the stubbed fetch answers with the status given.
function mount(stamp: string, phase: "waiting" | "preparing" | "failed") {
  hooks.next = 0;
  FinishPoll({ token: "made-up-token", stamp, phase });
}

describe("FinishPoll", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    hooks.slots.length = 0;
    refresh.mockClear();
    vi.stubGlobal("document", { hidden: false, addEventListener: () => undefined, removeEventListener: () => undefined });
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  function answerWith(body: { stamp: string; done: boolean }, status = 200) {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify(body), { status }));
    vi.stubGlobal("fetch", fetchMock);
    return fetchMock;
  }

  it("renders nothing", () => {
    expect(renderToStaticMarkup(<FinishPoll token="made-up-token" stamp="s" phase="preparing" />)).toBe("");
  });

  it("refreshes the page only when the stamp changes", async () => {
    answerWith({ stamp: "new", done: false });
    mount("old", "waiting");
    await vi.advanceTimersByTimeAsync(30_000);
    expect(refresh).toHaveBeenCalledTimes(1);
    answerWith({ stamp: "new", done: false });
    mount("new", "waiting");
    await vi.advanceTimersByTimeAsync(30_000);
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it("stops polling when the screen is done", async () => {
    const fetchMock = answerWith({ stamp: "same", done: true });
    mount("same", "preparing");
    await vi.advanceTimersByTimeAsync(60_000);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("stops polling when the link answers 404", async () => {
    const fetchMock = answerWith({ stamp: "", done: false }, 404);
    mount("same", "preparing");
    await vi.advanceTimersByTimeAsync(60_000);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("does not poll while the page is hidden", async () => {
    const fetchMock = answerWith({ stamp: "same", done: false });
    vi.stubGlobal("document", { hidden: true, addEventListener: () => undefined, removeEventListener: () => undefined });
    mount("same", "preparing");
    await vi.advanceTimersByTimeAsync(60_000);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
