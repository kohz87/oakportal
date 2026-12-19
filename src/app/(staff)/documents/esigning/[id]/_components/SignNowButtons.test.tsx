import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SelfSign } from "@/server/esigning/load-self-sign";
import { SignNowButtons } from "./SignNowButtons";

const h = vi.hoisted(() => ({ opens: 0, record: vi.fn(), clear: vi.fn(), cleanups: [] as Array<(() => void) | undefined>, refresh: vi.fn(), onOpenedInHook: null as null | (() => void) }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: h.refresh }) }));
vi.mock("react", async (original) => ({ ...(await original<typeof import("react")>()), useEffect: (effect: () => (() => void) | undefined) => void h.cleanups.push(effect()) }));
vi.mock("./use-sign-now-opens", () => ({ useSignNowOpens: () => ({ opens: h.opens, record: h.record, clear: h.clear }) }));
vi.mock("./use-refresh-on-return", () => ({ useRefreshOnReturn: vi.fn() }));
vi.mock("./use-sign-now", () => ({
  useSignNow: (_id: string, onOpened: () => void) => {
    h.onOpenedInHook = onOpened;
    return { opening: null, error: null, start: vi.fn() };
  },
}));

const selfSign: SelfSign = { recipientId: "zzRecipientA", signatureBoxes: 2, initialsBoxes: 0, hasSignature: true, hasInitials: false, canUseSaved: true };

beforeEach(() => {
  h.opens = 0;
  h.cleanups.length = 0;
  vi.clearAllMocks();
});

describe("SignNowButtons", () => {
  it("shows no note before a tab was opened", () => {
    expect(renderToStaticMarkup(<SignNowButtons envelopeId="zzEnvelope1" selfSign={selfSign} />)).not.toContain("opened in a new tab");
  });

  it("says where the signing page is once a tab was opened, wherever it was opened from", () => {
    h.opens = 1;
    const html = renderToStaticMarkup(<SignNowButtons envelopeId="zzEnvelope1" selfSign={selfSign} />);
    expect(html).toContain("The signing page opened in a new tab. Come back here when you have signed.");
    expect(html).toContain('role="status"');
  });

  it("records the open and tells its caller when the tab is opened", () => {
    const onOpened = vi.fn();
    renderToStaticMarkup(<SignNowButtons envelopeId="zzEnvelope1" selfSign={selfSign} onOpened={onOpened} />);
    h.onOpenedInHook?.();
    expect(h.record).toHaveBeenCalledTimes(1);
    expect(onOpened).toHaveBeenCalledTimes(1);
  });

  it("clears the opened state when the standing card goes, but not when the dialog's buttons go", () => {
    renderToStaticMarkup(<SignNowButtons envelopeId="zzEnvelope1" selfSign={selfSign} standing />);
    for (const cleanup of h.cleanups) cleanup?.();
    expect(h.clear).toHaveBeenCalledTimes(1);
    h.clear.mockClear();
    h.cleanups.length = 0;
    renderToStaticMarkup(<SignNowButtons envelopeId="zzEnvelope1" selfSign={selfSign} />);
    for (const cleanup of h.cleanups) cleanup?.();
    expect(h.clear).not.toHaveBeenCalled();
  });
});
