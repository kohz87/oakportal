import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { initialWizardState } from "../_lib/initial-wizard-state";
import { StepSigners } from "./StepSigners";
import type { WizardControls } from "./wizard-controls";

const seen = vi.hoisted(() => ({ box: {} as Record<string, (...values: unknown[]) => void>, patched: vi.fn(), pins: {} as Record<string, Record<string, unknown> | null> }));
vi.mock("./SignerEmailBox", () => ({
  SignerEmailBox: (props: Record<string, (...values: unknown[]) => void>) => {
    seen.box = props;
    return null;
  },
}));
vi.mock("./SignerList", () => ({
  SignerList: ({ signers, pin, below }: { signers: { id: string }[]; pin: (s: unknown) => { props: Record<string, unknown> } | null; below: (s: unknown) => React.ReactNode }) => {
    for (const signer of signers) seen.pins[signer.id] = pin(signer)?.props ?? null;
    return <>{signers.map((signer) => below(signer))}</>;
  },
}));
vi.mock("./use-officer-people", () => ({
  useOfficerPeople: () => ({
    people: [{ key: "officer-o1", name: "ZZ UX TEST pinned", role: "Director", email: "", address: "", contactId: "c-pinned", officerId: "o1", hasUnlinkedPost: true }],
    status: "done",
    patch: seen.patched,
  }),
}));
vi.mock("./use-pinned-signers", () => ({
  usePinnedSigners: () => ({ pinned: [], status: "done", busyId: null, error: "Save an email to Contacts first.", errorId: "c2", isPinned: (id: string) => id === "c-pinned", toggle: async () => undefined }),
}));
vi.mock("./PinnedCard", () => ({ PinnedCard: () => null }));
vi.mock("./ContactSearchCard", () => ({ ContactSearchCard: () => null }));
vi.mock("./ManualSignerForm", () => ({ ManualSignerForm: () => null }));
vi.mock("@/lib/db/client", () => ({ db: {} }));

describe("the signer rows of step 2", () => {
  const signer = (id: string, contactId: string | null, email: string) => ({ id, name: "ZZ UX TEST " + id, role: "Signer", email, group: "A", contactId, officerId: null });
  const signers = [signer("none", null, "a@kopi.example"), signer("noemail", "c1", ""), signer("ready", "c2", "b@kopi.example"), signer("pinned", "c-pinned", "")];
  const editSigner = vi.fn();
  const update = vi.fn();
  const render = (canPinSigners: boolean) => {
    const state = { ...initialWizardState(null, null), signers };
    const ctl = { state, pickers: { alwaysCc: [], canPinSigners }, update, editSigner, setPending: () => undefined, setFields: () => undefined };
    renderToStaticMarkup(<StepSigners ctl={ctl as unknown as WizardControls} />);
  };

  it("offers Pin only for someone with a contact, saying why one with no email cannot be pinned", () => {
    render(true);
    expect(seen.pins.none).toBeNull();
    expect(seen.pins.noemail).toMatchObject({ disabledReason: "Add an email to pin", pinned: false });
    expect(seen.pins.ready).toMatchObject({ disabledReason: null, pinned: false });
    expect(seen.pins.pinned).toMatchObject({ disabledReason: null, pinned: true });
    // A refusal is said on the row that was pressed, and on no other.
    expect(seen.pins.ready).toMatchObject({ error: "Save an email to Contacts first." });
    expect(seen.pins.noemail).toMatchObject({ error: null });
    render(false);
    expect(seen.pins.ready).toBeNull();
  });

  it("puts a saved email on the signer as the list is then, not as it was when the save began", () => {
    render(true);
    seen.box.onSaved!({ email: "late@kopi.example", contactId: "c9" }, { saved: true, linked: true });
    expect(editSigner).toHaveBeenCalledWith("pinned", { email: "late@kopi.example", contactId: "c9" });
    expect(update).not.toHaveBeenCalled();
  });

  it("shows an email in the People list only once Contacts holds it, and keeps a post to link until it is linked", () => {
    render(true);
    const patch = { email: "typed@kopi.example", contactId: "c-pinned" };
    seen.patched.mockClear();
    seen.box.onSaved!(patch, { saved: false, linked: false });
    expect(seen.patched).not.toHaveBeenCalled();
    seen.box.onSaved!(patch, { saved: true, linked: false });
    expect(seen.patched).toHaveBeenLastCalledWith(expect.objectContaining({ ...patch, hasUnlinkedPost: true }));
    seen.box.onSaved!(patch, { saved: true, linked: true });
    expect(seen.patched).toHaveBeenLastCalledWith(expect.objectContaining({ ...patch, hasUnlinkedPost: false }));
  });
});
