import { beforeEach, describe, expect, it, vi } from "vitest";
import { setAlwaysCcAction } from "../actions/set-always-cc-action";
import { useAlwaysCc } from "./use-always-cc";

const slots = vi.hoisted(() => ({ values: [] as unknown[], next: 0 }));
vi.mock("react", async (original) => {
  const { mockReactHooks } = await import("../../../../../../../tests/helpers/mock-react-hooks");
  return mockReactHooks(await original<typeof import("react")>(), slots);
});
vi.mock("../actions/set-always-cc-action", () => ({ setAlwaysCcAction: vi.fn() }));

// Calls the hook again, as a re-render would, and returns what it holds now.
const hook = useAlwaysCc;
const call = (initial: string[] = ["ops@example.com"]) => {
  slots.next = 0;
  return hook(initial);
};

describe("useAlwaysCc", () => {
  beforeEach(() => {
    slots.values.length = 0;
    vi.mocked(setAlwaysCcAction).mockReset();
  });

  it("takes the server's list after a tick", async () => {
    vi.mocked(setAlwaysCcAction).mockResolvedValue({ ok: true, emails: ["ops@example.com", "zz@example.com"] });
    await call().set("zz@example.com", true);
    const after = call();
    expect(after.list).toEqual(["ops@example.com", "zz@example.com"]);
    expect(after.has("ZZ@example.com")).toBe(true);
    expect(after.busy).toBeNull();
    expect(after.error).toBeNull();
  });

  it("keeps the list and shows the message on refusal", async () => {
    vi.mocked(setAlwaysCcAction).mockResolvedValue({
      ok: false,
      error: "Check the form.",
      fieldErrors: { emails: ["Use at most 10 addresses."] },
    });
    await call().set("zz@example.com", true);
    const after = call();
    expect(after.list).toEqual(["ops@example.com"]);
    expect(after.error).toBe("Use at most 10 addresses.");
  });

  it("says so when the call cannot be sent", async () => {
    vi.mocked(setAlwaysCcAction).mockRejectedValue(new Error("offline"));
    await call().set("zz@example.com", true);
    const after = call();
    expect(after.error).toBe("The list could not be saved. Check your connection and try again.");
    expect(after.list).toEqual(["ops@example.com"]);
    expect(after.busy).toBeNull();
  });

  it("does not start a second save while one runs", async () => {
    let finish: (value: { ok: true; emails: string[] }) => void = () => undefined;
    vi.mocked(setAlwaysCcAction).mockReturnValue(new Promise((resolve) => (finish = resolve)));
    const cc = call();
    const first = cc.set("zz@example.com", true);
    const second = cc.set("pm@example.com", true);
    expect(call().busy).toBe("zz@example.com");
    finish({ ok: true, emails: ["zz@example.com"] });
    await Promise.all([first, second]);
    expect(setAlwaysCcAction).toHaveBeenCalledTimes(1);
  });

  it("setMany saves each address in order and ends with the last list", async () => {
    vi.mocked(setAlwaysCcAction)
      .mockResolvedValueOnce({ ok: true, emails: ["a@example.com"] })
      .mockResolvedValueOnce({ ok: true, emails: ["a@example.com", "b@example.com"] })
      .mockResolvedValueOnce({ ok: true, emails: ["a@example.com", "b@example.com", "c@example.com"] });
    await call().setMany(["a@example.com", "b@example.com", "c@example.com"], true);
    expect(vi.mocked(setAlwaysCcAction).mock.calls.map(([input]) => (input as { email: string }).email)).toEqual(["a@example.com", "b@example.com", "c@example.com"]);
    const after = call();
    expect(after.list).toEqual(["a@example.com", "b@example.com", "c@example.com"]);
    expect(after.busy).toBeNull();
  });

  it("setMany stops at the first refusal and shows its reason", async () => {
    vi.mocked(setAlwaysCcAction)
      .mockResolvedValueOnce({ ok: true, emails: ["a@example.com"] })
      .mockResolvedValueOnce({ ok: false, error: "Check the form.", fieldErrors: { emails: ["Use at most 10 addresses."] } });
    await call().setMany(["a@example.com", "b@example.com", "c@example.com"], true);
    expect(setAlwaysCcAction).toHaveBeenCalledTimes(2);
    const after = call();
    expect(after.error).toBe("Use at most 10 addresses.");
    expect(after.list).toEqual(["a@example.com"]);
    expect(after.busy).toBeNull();
  });

  it("setMany and set do nothing while a batch runs", async () => {
    let finish: (value: { ok: true; emails: string[] }) => void = () => undefined;
    vi.mocked(setAlwaysCcAction).mockReturnValue(new Promise((resolve) => (finish = resolve)));
    const cc = call();
    const batch = cc.setMany(["a@example.com"], true);
    await cc.set("b@example.com", true);
    await cc.setMany(["c@example.com"], true);
    finish({ ok: true, emails: ["a@example.com"] });
    await batch;
    expect(setAlwaysCcAction).toHaveBeenCalledTimes(1);
  });
});
