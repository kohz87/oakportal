import { beforeEach, describe, expect, it, vi } from "vitest";
import type { WizardSigner } from "../_lib/wizard-types";
import { listSignerEmailCompaniesAction } from "../actions/list-signer-email-companies-action";
import { useSignerEmailCompanies } from "./use-signer-email-companies";

const slots = vi.hoisted(() => ({ values: [] as unknown[], next: 0 }));
vi.mock("react", async (original) => (await import("../../../../../../../tests/helpers/mock-react-hooks")).mockReactHooks(await original(), slots));
vi.mock("../actions/list-signer-email-companies-action", () => ({ listSignerEmailCompaniesAction: vi.fn() }));

const signer: WizardSigner = { id: "s1", name: "ZZ UX TEST Mei", role: "Signer", email: "mei@example.com", address: "", contactId: "c1", officerId: null, group: "A" };
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));
const useCall = (signers: WizardSigner[], companyId: string) => {
  slots.next = 0;
  return useSignerEmailCompanies(signers, companyId);
};

describe("useSignerEmailCompanies", () => {
  beforeEach(() => {
    slots.values.length = 0;
    vi.clearAllMocks();
    vi.mocked(listSignerEmailCompaniesAction).mockResolvedValue({ ok: true, companies: { s1: "ZZ UX TEST Harbour" } });
  });

  it("asks for the signers with a contact and an email, again when the company changes, and not otherwise", async () => {
    const loose = { ...signer, id: "s2", contactId: null };
    useCall([signer, loose], "co1");
    await settle();
    expect(useCall([signer, loose], "co1")).toEqual({ s1: "ZZ UX TEST Harbour" });
    useCall([signer], "co2");
    expect(vi.mocked(listSignerEmailCompaniesAction).mock.calls.map((call) => call[0])).toEqual([
      { companyId: "co1", signers: [{ id: "s1", contactId: "c1", email: "mei@example.com" }] },
      { companyId: "co2", signers: [{ id: "s1", contactId: "c1", email: "mei@example.com" }] },
    ]);
  });

  it("marks nothing, and asks nothing, without such a signer", () => {
    expect(useCall([{ ...signer, email: "" }], "co1")).toEqual({});
    expect(listSignerEmailCompaniesAction).not.toHaveBeenCalled();
  });
});
