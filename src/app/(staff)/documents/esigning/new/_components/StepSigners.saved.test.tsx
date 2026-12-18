import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { initialWizardState } from "../_lib/initial-wizard-state";
import { StepSigners } from "./StepSigners";
import type { SignerEditContext } from "../_lib/signer-edit-context";
import type { WizardControls } from "./wizard-controls";

const seen = vi.hoisted(() => ({ onEdit: null as unknown as (id: string, patch: unknown) => void, context: null as unknown as SignerEditContext, officersReload: vi.fn(), pinsReload: vi.fn(), pins: {} as Record<string, Record<string, unknown> | null> }));
vi.mock("./SignerList", () => ({
  SignerList: ({ signers, pin, edit, onEdit }: { signers: { id: string }[]; pin: (s: unknown) => { props: Record<string, unknown> } | null; edit: (s: unknown) => SignerEditContext; onEdit: (id: string, patch: unknown) => void }) => {
    for (const signer of signers) seen.pins[signer.id] = pin(signer)?.props ?? null;
    seen.onEdit = onEdit;
    seen.context = edit(signers[3]);
    return null;
  },
}));
vi.mock("./use-officer-people", () => ({
  useOfficerPeople: () => ({
    people: [{ key: "officer-o1", name: "ZZ UX TEST pinned", role: "Director", email: "", address: "", contactId: "c-pinned", officerId: "o1" }],
    status: "done",
    reload: seen.officersReload,
  }),
}));
vi.mock("./use-pinned-signers", () => ({
  usePinnedSigners: () => ({ pinned: [], status: "done", busyId: null, error: "Save an email to Contacts first.", errorId: "c2", isPinned: (id: string) => id === "c-pinned", toggle: async () => undefined, reload: seen.pinsReload }),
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

  it("puts an edit on the signers as they are then, not as they were when the save began", () => {
    render(true);
    seen.onEdit("pinned", { name: "ZZ UX TEST pinned", email: "late@kopi.example", contactId: "c9" });
    expect(editSigner).toHaveBeenCalledWith("pinned", { name: "ZZ UX TEST pinned", email: "late@kopi.example", contactId: "c9" });
    expect(update).not.toHaveBeenCalled();
  });

  it("reloads the officers and the pinned signers after a contact changed", () => {
    render(true);
    seen.context.onSaved();
    expect(seen.officersReload).toHaveBeenCalledOnce();
    expect(seen.pinsReload).toHaveBeenCalledOnce();
    expect(seen.context.person).toMatchObject({ contactId: "c-pinned" });
    expect(seen.context.signerContactIds).toEqual(["c1", "c2"]);
  });
});
