import { beforeEach, describe, expect, it, vi } from "vitest";
import { startSignNowAction } from "../actions/start-sign-now-action";
import { useSignNow } from "./use-sign-now";

const slots = vi.hoisted(() => ({ values: [] as unknown[], next: 0 }));
vi.mock("react", async (original) => (await import("../../../../../../../tests/helpers/mock-react-hooks")).mockReactHooks(await original(), slots));
vi.mock("../actions/start-sign-now-action", () => ({ startSignNowAction: vi.fn() }));

// Made-up address of a signing page on a made-up host; the test never reads the value back into a message.
const URL_VALUE = "https://sign.example.test/s/made-up-token/enter?m=auto";
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));
const useCall = () => {
  slots.next = 0;
  return useSignNow("zzEnvelope1");
};

describe("useSignNow", () => {
  let assign: ReturnType<typeof vi.fn>;
  beforeEach(() => {
    slots.values.length = 0;
    vi.clearAllMocks();
    assign = vi.fn();
    vi.stubGlobal("window", { location: { assign }, addEventListener: vi.fn(), removeEventListener: vi.fn() });
  });

  it("goes to the signing page when the action gives an address", async () => {
    vi.mocked(startSignNowAction).mockResolvedValue({ ok: true, url: URL_VALUE });
    const hook = useCall();
    await hook.start("auto");
    expect(assign).toHaveBeenCalledWith(URL_VALUE);
    expect(startSignNowAction).toHaveBeenCalledWith({ envelopeId: "zzEnvelope1", mode: "auto" });
  });

  it("shows the action's error and allows another try", async () => {
    vi.mocked(startSignNowAction).mockResolvedValueOnce({ ok: false, error: "Save a signature first.", fieldErrors: {} });
    const first = useCall();
    await first.start("auto");
    await settle();
    expect(useCall().error).toBe("Save a signature first.");
    expect(assign).not.toHaveBeenCalled();
    vi.mocked(startSignNowAction).mockResolvedValueOnce({ ok: true, url: URL_VALUE });
    await useCall().start("hand");
    expect(startSignNowAction).toHaveBeenCalledTimes(2);
    expect(assign).toHaveBeenCalledTimes(1);
  });

  it("gives the plain message when the action throws", async () => {
    vi.mocked(startSignNowAction).mockRejectedValueOnce(new Error("network down"));
    await useCall().start("hand");
    expect(useCall().error).toBe("We could not open the signing page. Try again.");
  });

  it("calls the action once for a double press", async () => {
    vi.mocked(startSignNowAction).mockReturnValue(new Promise(() => undefined));
    const hook = useCall();
    void hook.start("auto");
    void useCall().start("auto");
    await settle();
    expect(startSignNowAction).toHaveBeenCalledTimes(1);
  });
});
