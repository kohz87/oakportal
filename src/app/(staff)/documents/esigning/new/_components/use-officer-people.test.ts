import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SignerSource } from "../_lib/signer-source-types";
import { loadSignerSourcesAction } from "../actions/load-signer-sources-action";
import { useOfficerPeople } from "./use-officer-people";

const slots = vi.hoisted(() => ({ values: [] as unknown[], next: 0 }));
vi.mock("react", async (original) => (await import("../../../../../../../tests/helpers/mock-react-hooks")).mockReactHooks(await original(), slots));
vi.mock("../actions/load-signer-sources-action", () => ({ loadSignerSourcesAction: vi.fn() }));

const officer: SignerSource = { key: "officer-o1", name: "ZZ UX TEST Mei Ling", role: "Director", email: "", address: "", contactId: null, officerId: "o1" };
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));
const useCall = (companyId: string | null) => {
  slots.next = 0;
  return useOfficerPeople(companyId);
};

describe("useOfficerPeople", () => {
  beforeEach(() => {
    slots.values.length = 0;
    vi.clearAllMocks();
    vi.mocked(loadSignerSourcesAction).mockResolvedValue({ ok: true, officers: [officer], contacts: [] });
  });

  it("loads the company's people, and is loading until they arrive", async () => {
    expect(useCall("c1")).toMatchObject({ people: [], status: "loading" });
    await settle();
    expect(useCall("c1")).toMatchObject({ people: [officer], status: "done" });
    expect(loadSignerSourcesAction).toHaveBeenCalledWith({ companyId: "c1", query: "" });
  });

  it("says it failed when the people cannot be loaded", async () => {
    vi.mocked(loadSignerSourcesAction).mockResolvedValue({ ok: false, error: "No.", fieldErrors: {} });
    useCall("c1");
    await settle();
    expect(useCall("c1")).toMatchObject({ people: [], status: "failed" });
  });

  it("makes no call and is done when there is no company", () => {
    expect(useCall(null)).toMatchObject({ people: [], status: "done" });
    expect(loadSignerSourcesAction).not.toHaveBeenCalled();
  });

  it("reloads after a contact changed, keeping the list on screen meanwhile", async () => {
    useCall("c1");
    await settle();
    const fresh = { ...officer, contactId: "k1", email: "mei@kopi.example" };
    vi.mocked(loadSignerSourcesAction).mockResolvedValue({ ok: true, officers: [fresh], contacts: [] });
    useCall("c1").reload();
    expect(useCall("c1")).toMatchObject({ people: [officer], status: "done" });
    await settle();
    expect(useCall("c1").people).toEqual([fresh]);
    expect(loadSignerSourcesAction).toHaveBeenCalledTimes(2);
  });
});
