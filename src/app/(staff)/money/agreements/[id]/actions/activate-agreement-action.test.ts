import { describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ activateAgreement: vi.fn() }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({}) }));
vi.mock("@/server/agreements/activate-agreement", () => ({ activateAgreement: mocks.activateAgreement }));
vi.mock("@/app/(staff)/money/agreements/_lib/revalidate-agreement", () => ({ revalidateAgreement: () => undefined }));
const { activateAgreementAction } = await import("./activate-agreement-action");

describe("activateAgreementAction", () => {
  it("passes the reason typed in the dialog to the service", async () => {
    mocks.activateAgreement.mockResolvedValue({ clientServiceIds: ["s1"] });
    const form = new FormData();
    form.set("agreementId", "a1");
    form.set("reason", "Client signed on paper");
    expect(await activateAgreementAction(null, form)).toEqual({ ok: true, count: 1 });
    expect(mocks.activateAgreement).toHaveBeenCalledWith(expect.anything(), { agreementId: "a1", reason: "Client signed on paper" }, "MANUAL");
  });

  it("sends no reason for the retry button, whose form has no reason field", async () => {
    mocks.activateAgreement.mockResolvedValue({ clientServiceIds: ["s1"] });
    const form = new FormData();
    form.set("agreementId", "a1");
    expect(await activateAgreementAction(null, form)).toEqual({ ok: true, count: 1 });
    expect(mocks.activateAgreement).toHaveBeenLastCalledWith(expect.anything(), { agreementId: "a1", reason: undefined }, "MANUAL");
  });
});
