import { describe, expect, it, vi } from "vitest";

// The hook is exercised through React's own store hook, which is mocked to read the snapshot directly.
vi.mock("react", async (original) => ({
  ...(await original<typeof import("react")>()),
  useSyncExternalStore: (subscribe: (cb: () => void) => () => void, snapshot: () => number) => {
    const off = subscribe(() => undefined);
    off();
    return snapshot();
  },
  useCallback: (fn: unknown) => fn,
}));

import { useSignNowOpens } from "./use-sign-now-opens";

describe("useSignNowOpens", () => {
  it("counts the tabs opened for one envelope, and not for another", () => {
    expect(useSignNowOpens("zzEnvelopeA").opens).toBe(0);
    useSignNowOpens("zzEnvelopeA").record();
    useSignNowOpens("zzEnvelopeA").record();
    expect(useSignNowOpens("zzEnvelopeA").opens).toBe(2);
    expect(useSignNowOpens("zzEnvelopeB").opens).toBe(0);
  });

  it("forgets the opens of one envelope when cleared", () => {
    useSignNowOpens("zzEnvelopeC").record();
    useSignNowOpens("zzEnvelopeC").clear();
    expect(useSignNowOpens("zzEnvelopeC").opens).toBe(0);
  });
});
