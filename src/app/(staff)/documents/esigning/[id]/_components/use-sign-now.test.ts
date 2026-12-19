import { beforeEach, describe, expect, it, vi } from "vitest";
import { startSignNowAction } from "../actions/start-sign-now-action";
import { useSignNow } from "./use-sign-now";

const slots = vi.hoisted(() => ({ values: [] as unknown[], next: 0 }));
vi.mock("react", async (original) => (await import("../../../../../../../tests/helpers/mock-react-hooks")).mockReactHooks(await original(), slots));
vi.mock("../actions/start-sign-now-action", () => ({ startSignNowAction: vi.fn() }));

// Made-up address of a signing page on a made-up host; the test never reads the value back into a message.
const URL_VALUE = "https://sign.example.test/s/made-up-token/enter?m=auto";
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));
let onOpened: ReturnType<typeof vi.fn<() => void>>;
const useCall = () => {
  slots.next = 0;
  return useSignNow("zzEnvelope1", onOpened);
};

describe("useSignNow", () => {
  let assign: ReturnType<typeof vi.fn>;
  let open: ReturnType<typeof vi.fn>;
  let tab: { opener: unknown; location: { replace: ReturnType<typeof vi.fn> }; close: ReturnType<typeof vi.fn>; document: { body: { textContent: string } } };
  beforeEach(() => {
    slots.values.length = 0;
    vi.clearAllMocks();
    assign = vi.fn();
    onOpened = vi.fn<() => void>();
    tab = { opener: "set", location: { replace: vi.fn() }, close: vi.fn(), document: { body: { textContent: "" } } };
    open = vi.fn(() => tab);
    vi.stubGlobal("window", { location: { assign }, open, addEventListener: vi.fn(), removeEventListener: vi.fn() });
  });

  it("opens a blank tab inside the click, before the action answers", async () => {
    let answer: (value: { ok: true; url: string }) => void = () => undefined;
    vi.mocked(startSignNowAction).mockReturnValue(new Promise((resolve) => (answer = resolve)));
    const pending = useCall().start("auto");
    expect(open).toHaveBeenCalledTimes(1);
    expect(open).toHaveBeenCalledWith("", "_blank");
    expect(tab.location.replace).not.toHaveBeenCalled();
    answer({ ok: true, url: URL_VALUE });
    await pending;
  });

  it("sends the new tab to the signing page and leaves this tab alone", async () => {
    vi.mocked(startSignNowAction).mockResolvedValue({ ok: true, url: URL_VALUE });
    await useCall().start("auto");
    expect(tab.location.replace).toHaveBeenCalledWith(URL_VALUE);
    expect(assign).not.toHaveBeenCalled();
    expect(tab.opener).toBeNull();
    expect(startSignNowAction).toHaveBeenCalledWith({ envelopeId: "zzEnvelope1", mode: "auto" });
    expect(onOpened).toHaveBeenCalledTimes(1);
    expect(useCall().opening).toBeNull();
  });

  it("still sends the tab to the address when the placeholder line cannot be written", async () => {
    Object.defineProperty(tab, "document", {
      get() {
        throw new Error("tab not reachable");
      },
    });
    vi.mocked(startSignNowAction).mockResolvedValue({ ok: true, url: URL_VALUE });
    await useCall().start("auto");
    expect(startSignNowAction).toHaveBeenCalledTimes(1);
    expect(tab.location.replace).toHaveBeenCalledWith(URL_VALUE);
    expect(useCall().opening).toBeNull();
    expect(onOpened).toHaveBeenCalledTimes(1);
  });

  it("does not report an opened tab when the browser blocked it", async () => {
    open.mockReturnValue(null);
    vi.mocked(startSignNowAction).mockResolvedValue({ ok: true, url: URL_VALUE });
    await useCall().start("hand");
    expect(assign).toHaveBeenCalledWith(URL_VALUE);
    expect(onOpened).not.toHaveBeenCalled();
  });

  it("closes the blank tab and shows the error when the action refuses", async () => {
    vi.mocked(startSignNowAction).mockResolvedValueOnce({ ok: false, error: "Save a signature first.", fieldErrors: {} });
    await useCall().start("auto");
    await settle();
    expect(useCall().error).toBe("Save a signature first.");
    expect(tab.close).toHaveBeenCalledTimes(1);
    expect(tab.location.replace).not.toHaveBeenCalled();
    expect(assign).not.toHaveBeenCalled();
    vi.mocked(startSignNowAction).mockResolvedValueOnce({ ok: true, url: URL_VALUE });
    await useCall().start("hand");
    expect(startSignNowAction).toHaveBeenCalledTimes(2);
    expect(tab.location.replace).toHaveBeenCalledTimes(1);
    expect(onOpened).toHaveBeenCalledTimes(1);
  });

  it("closes the blank tab and gives the plain message when the action throws", async () => {
    vi.mocked(startSignNowAction).mockRejectedValueOnce(new Error("network down"));
    await useCall().start("hand");
    expect(useCall().error).toBe("We could not open the signing page. Try again.");
    expect(tab.close).toHaveBeenCalledTimes(1);
    expect(assign).not.toHaveBeenCalled();
  });

  it("falls back to this tab when the browser blocks the new one", async () => {
    open.mockReturnValue(null);
    vi.mocked(startSignNowAction).mockResolvedValue({ ok: true, url: URL_VALUE });
    await useCall().start("hand");
    expect(assign).toHaveBeenCalledWith(URL_VALUE);
  });

  it("opens one tab and calls the action once for a double press", async () => {
    vi.mocked(startSignNowAction).mockReturnValue(new Promise(() => undefined));
    void useCall().start("auto");
    void useCall().start("auto");
    await settle();
    expect(startSignNowAction).toHaveBeenCalledTimes(1);
    expect(open).toHaveBeenCalledTimes(1);
  });

  it("never logs the signing address", async () => {
    const spies = (["log", "info", "warn", "error"] as const).map((name) => vi.spyOn(console, name).mockImplementation(() => undefined));
    vi.mocked(startSignNowAction).mockResolvedValue({ ok: true, url: URL_VALUE });
    await useCall().start("auto");
    for (const spy of spies) expect(JSON.stringify(spy.mock.calls)).not.toContain(URL_VALUE);
    for (const spy of spies) spy.mockRestore();
  });
});
