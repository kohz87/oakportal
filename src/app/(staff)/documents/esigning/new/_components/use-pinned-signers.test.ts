import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SignerSource } from "../_lib/signer-source-types";
import { listPinnedSignersAction } from "../actions/list-pinned-signers-action";
import { pinSignerAction } from "../actions/pin-signer-action";
import { unpinSignerAction } from "../actions/unpin-signer-action";
import { usePinnedSigners } from "./use-pinned-signers";

const slots = vi.hoisted(() => ({ values: [] as unknown[], next: 0 }));
vi.mock("react", async (original) => (await import("../../../../../../../tests/helpers/mock-react-hooks")).mockReactHooks(await original(), slots));
vi.mock("../actions/list-pinned-signers-action", () => ({ listPinnedSignersAction: vi.fn() }));
vi.mock("../actions/pin-signer-action", () => ({ pinSignerAction: vi.fn() }));
vi.mock("../actions/unpin-signer-action", () => ({ unpinSignerAction: vi.fn() }));

const ann: SignerSource = { key: "pinned-c1", name: "ZZ UX TEST Ann", role: "Signer", email: "ann@kopi.example", address: "", contactId: "c1", officerId: null };
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));
const useCall = (enabled: boolean) => {
  slots.next = 0;
  return usePinnedSigners(enabled);
};

describe("usePinnedSigners", () => {
  beforeEach(() => {
    slots.values.length = 0;
    vi.clearAllMocks();
    vi.mocked(listPinnedSignersAction).mockResolvedValue({ ok: true, pinned: [] });
    vi.mocked(pinSignerAction).mockResolvedValue({ ok: true });
    vi.mocked(unpinSignerAction).mockResolvedValue({ ok: true });
  });

  it("makes no call when disabled", () => {
    expect(useCall(false)).toMatchObject({ pinned: [], status: "done" });
    expect(listPinnedSignersAction).not.toHaveBeenCalled();
  });

  it("loads the pinned people", async () => {
    vi.mocked(listPinnedSignersAction).mockResolvedValue({ ok: true, pinned: [ann] });
    expect(useCall(true)).toMatchObject({ status: "loading" });
    await settle();
    const state = useCall(true);
    expect(state).toMatchObject({ pinned: [ann], status: "done" });
    expect(state.isPinned("c1")).toBe(true);
  });

  it("pins a person and reloads the list", async () => {
    useCall(true);
    await settle();
    await useCall(true).toggle("c1");
    // The next render sees the reload that the pin asked for, and loads the list again.
    useCall(true);
    await settle();
    expect(pinSignerAction).toHaveBeenCalledWith("c1");
    expect(listPinnedSignersAction).toHaveBeenCalledTimes(2);
  });

  it("unpins a person who is pinned", async () => {
    vi.mocked(listPinnedSignersAction).mockResolvedValue({ ok: true, pinned: [ann] });
    useCall(true);
    await settle();
    await useCall(true).toggle("c1");
    expect(unpinSignerAction).toHaveBeenCalledWith("c1");
    expect(pinSignerAction).not.toHaveBeenCalled();
  });

  it("shows the refusal the server gave", async () => {
    vi.mocked(pinSignerAction).mockResolvedValue({ ok: false, error: "Save an email for ZZ UX TEST Ann to Contacts first.", fieldErrors: {} });
    useCall(true);
    await settle();
    await useCall(true).toggle("c1");
    expect(useCall(true).error).toBe("Save an email for ZZ UX TEST Ann to Contacts first.");
  });

  it("shows a plain message when the call throws", async () => {
    vi.mocked(pinSignerAction).mockRejectedValue(new Error("network"));
    useCall(true);
    await settle();
    await useCall(true).toggle("c1");
    expect(useCall(true).error).toBe("The pin could not be saved. Try again.");
  });

  it("ignores a second press while one is saving", async () => {
    let answer: (value: unknown) => void = () => undefined;
    vi.mocked(pinSignerAction).mockReturnValue(new Promise((resolve) => (answer = resolve)) as never);
    useCall(true);
    await settle();
    const first = useCall(true).toggle("c1");
    await useCall(true).toggle("c1");
    answer({ ok: true });
    await first;
    expect(pinSignerAction).toHaveBeenCalledTimes(1);
  });
});

describe("usePinnedSigners reloading", () => {
  it("keeps the list on screen while it reloads after a pin, so nothing blinks or loses focus", async () => {
    slots.values.length = 0;
    vi.mocked(listPinnedSignersAction).mockResolvedValue({ ok: true, pinned: [ann] });
    useCall(true);
    await settle();
    vi.mocked(listPinnedSignersAction).mockReturnValue(new Promise(() => undefined) as never);
    vi.mocked(unpinSignerAction).mockResolvedValue({ ok: true });
    void useCall(true).toggle("c1");
    await settle();
    expect(useCall(true)).toMatchObject({ status: "done", pinned: [ann], busyId: "c1" });
  });

  it("loads again when asked after a failure", async () => {
    slots.values.length = 0;
    vi.mocked(listPinnedSignersAction).mockReset().mockResolvedValue({ ok: true, pinned: [] });
    vi.mocked(listPinnedSignersAction).mockRejectedValueOnce(new Error("offline"));
    useCall(true);
    await settle();
    expect(useCall(true)).toMatchObject({ status: "failed" });
    useCall(true).retry();
    await settle();
    expect(useCall(true)).toMatchObject({ status: "done" });
    expect(listPinnedSignersAction).toHaveBeenCalledTimes(2);
  });

  it("loads again with the new company, for its emails", async () => {
    slots.values.length = 0;
    vi.clearAllMocks();
    vi.mocked(listPinnedSignersAction).mockResolvedValue({ ok: true, pinned: [] });
    const useFor = (companyId: string) => {
      slots.next = 0;
      return usePinnedSigners(true, companyId);
    };
    useFor("co1");
    await settle();
    useFor("co2");
    await settle();
    expect(vi.mocked(listPinnedSignersAction).mock.calls).toEqual([["co1"], ["co2"]]);
  });

  it("ignores a failure that arrives for a company no longer chosen", async () => {
    slots.values.length = 0;
    vi.clearAllMocks();
    let fail: (reason: Error) => void = () => undefined;
    vi.mocked(listPinnedSignersAction).mockReturnValueOnce(new Promise((_resolve, reject) => (fail = reject)));
    vi.mocked(listPinnedSignersAction).mockResolvedValue({ ok: true, pinned: [] });
    const useFor = (companyId: string) => {
      slots.next = 0;
      return usePinnedSigners(true, companyId);
    };
    useFor("co1");
    useFor("co2");
    await settle();
    fail(new Error("offline"));
    await settle();
    expect(useFor("co2").status).toBe("done");
  });
});
