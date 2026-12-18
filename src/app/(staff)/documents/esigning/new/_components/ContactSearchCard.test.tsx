import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { SearchField } from "@/components/ui";
import { findElements } from "../../../../../../../tests/helpers/find-elements";
import { loadSignerSourcesAction } from "../actions/load-signer-sources-action";
import { ContactSearchCard, type ContactSearchCardProps } from "./ContactSearchCard";
import { SignerPersonRow } from "./SignerPersonRow";

vi.mock("@/lib/db/client", () => ({ db: {} }));

const slots = vi.hoisted(() => ({ values: [] as unknown[], next: 0 }));
vi.mock("react", async (original) => (await import("../../../../../../../tests/helpers/mock-react-hooks")).mockReactHooks(await original(), slots));
vi.mock("../actions/load-signer-sources-action", () => ({ loadSignerSourcesAction: vi.fn() }));

const HINT = "Type at least 2 characters of a name or email.";

describe("ContactSearchCard", () => {
  let props: ContactSearchCardProps;

  // Calls the card as a function, so its state and effects carry from one call to the next.
  function card() {
    slots.next = 0;
    return ContactSearchCard(props);
  }
  const typeInto = (value: string) => {
    findElements(card(), (element) => element.type === SearchField)[0]!.props.onChange(value);
    card();
  };
  const rows = () => findElements(card(), (element) => element.type === SignerPersonRow);
  const texts = () => findElements(card(), (element) => element.props.className === "foot-note" || element.props.role === "alert").map((element) => element.props.children);

  beforeEach(() => {
    vi.useFakeTimers();
    slots.values.length = 0;
    vi.clearAllMocks();
    props = { isAdded: () => false, onAdd: () => undefined };
    vi.mocked(loadSignerSourcesAction).mockResolvedValue({
      ok: true,
      officers: [],
      contacts: [{ key: "c1", name: "ZZ UX TEST Zed", role: "Contact", email: "zed@kopi.example", address: "", contactId: "c1", officerId: null }],
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("shows only the hint while the box is empty, and does not search", async () => {
    card();
    await vi.advanceTimersByTimeAsync(1000);
    expect(loadSignerSourcesAction).not.toHaveBeenCalled();
    expect(texts()).toContain(HINT);
    expect(rows()).toHaveLength(0);
  });

  it("waits for two characters: one character searches nothing", async () => {
    typeInto("z");
    await vi.advanceTimersByTimeAsync(1000);
    expect(loadSignerSourcesAction).not.toHaveBeenCalled();
    expect(texts()).toContain(HINT);
  });

  it("searches after two characters and shows the matches", async () => {
    typeInto("zz");
    await vi.advanceTimersByTimeAsync(250);
    expect(loadSignerSourcesAction).toHaveBeenCalledTimes(1);
    const request = vi.mocked(loadSignerSourcesAction).mock.calls[0]![0] as Record<string, unknown>;
    expect(request).toEqual({ companyId: null, query: "zz" });
    expect(request).not.toHaveProperty("browse");
    expect(rows()).toHaveLength(1);
  });

  it("searches with the envelope's company, and again when the company changes", async () => {
    props = { ...props, companyId: "co1" };
    typeInto("zz");
    await vi.advanceTimersByTimeAsync(250);
    props = { ...props, companyId: "co2" };
    card();
    await vi.advanceTimersByTimeAsync(250);
    expect(vi.mocked(loadSignerSourcesAction).mock.calls.map((call) => call[0])).toEqual([
      { companyId: null, forCompanyId: "co1", query: "zz" },
      { companyId: null, forCompanyId: "co2", query: "zz" },
    ]);
  });

  it("says no contact matches when nothing is found", async () => {
    vi.mocked(loadSignerSourcesAction).mockResolvedValue({ ok: true, officers: [], contacts: [] });
    typeInto("qq");
    await vi.advanceTimersByTimeAsync(250);
    expect(texts()).toContain("No contact matches.");
  });

  it("shows the error when the search fails", async () => {
    vi.mocked(loadSignerSourcesAction).mockResolvedValue({ ok: false, error: "Contacts are unavailable.", fieldErrors: {} });
    typeInto("qq");
    await vi.advanceTimersByTimeAsync(250);
    expect(texts()).toContain("Contacts are unavailable.");
  });

  it("clears the matches and shows the hint again when the box drops to one character", async () => {
    typeInto("zz");
    await vi.advanceTimersByTimeAsync(250);
    expect(rows()).toHaveLength(1);
    typeInto("z");
    await vi.advanceTimersByTimeAsync(250);
    expect(rows()).toHaveLength(0);
    expect(texts()).toContain(HINT);
  });
});
